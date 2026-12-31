// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import org.lachikhins.zanatiymore.common.exception.*;
import org.lachikhins.zanatiymore.media.MediaRepository;
import org.lachikhins.zanatiymore.media.MediaService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.lachikhins.zanatiymore.auth.JwtService;
import org.lachikhins.zanatiymore.common.MailDelivery;
import java.io.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.util.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

@Service
class CardService {
    private final CardRepository repository;
    private final MediaRepository media;
    private final List<Document> examples;
    private FixtureCatalog fixtures;
    @Autowired MailDelivery mail;
    @Autowired JwtService tokens;
    @Value("${PUBLIC_SITE_URL:}") String site;

    @Autowired
    void configureFixtures(@Value("${app.cards.fixtures:}") String path, ObjectMapper mapper) throws IOException {
        if (!path.isBlank()) fixtures = FixtureCatalog.load(mapper.readTree(new File(path)),mapper.createObjectNode());
    }

    LocalDateTime now() {
        return fixtures == null ? LocalDateTime.now(ZONE) : fixtures.now();
    }

    CardService(CardRepository repository, MediaRepository media, @Value("${app.cards.demo:true}") boolean demo) {
        this.media=media;
        this.repository=repository;
        examples=demo?Examples.cards():List.of();
    }

    List<Document> live() {
        var all=new ArrayList<>(fixtures == null ? examples :
                fixtures.documents().stream().filter(Document::published).toList());
        all.addAll(repository.live());
        return all;
    }

    List<Document> mine(long owner) { return repository.mine(owner); }

    Access access(long user,String slug) {
        if (Objects.equals(repository.creator(slug,false),user))
            return new Access(true,repository.coowners(slug),repository.contacts(slug));
        find(mine(user),slug);
        return new Access(false,List.of(),repository.contacts(slug).stream().filter(c->!"Приглашён".equals(c.role())).toList());
    }

    @Transactional
    public Access grant(long user,String slug,String email){
        requireCreator(user,slug);
        String address=email.strip().toLowerCase(Locale.ROOT);
        Long id=repository.account(address);
        require(id!=null,"Пользователь не зарегистрирован");
        require(id!=user,"Вы уже владелец");
        require(site.startsWith("https://")||site.startsWith("http://localhost:"),"Настройте PUBLIC_SITE_URL");
        String secret=tokens.generateRefreshToken();
        require(repository.invite(slug,id,tokens.hashToken(secret)),"Сохраните название организации или проверьте действующие права");
        var doc=find(mine(user),slug);
        mail.send(address,"Приглашение", "Вас приглашают стать администратором организации «"+
                doc.card().organizer().replaceAll("[\\r\\n]"," ")+"». Войдите под приглашённой почтой и подтвердите доступ в течение 7 дней.\n"+
                site.replaceFirst("/$","")+"/editor#invite="+secret);
        return access(user,slug);
    }

    @Transactional
    public void accept(long user,String token){
        require(repository.accept(user,tokens.hashToken(token)),"Войдите под приглашённой почтой или запросите новую ссылку");
    }

    private void requireCreator(long user,String slug) {
        if (!Objects.equals(repository.creator(slug,true),user))
            throw new NotFoundException("Управление доступом недоступно");
    }


    @Transactional
    public Access revoke(long user,String slug,long id) {
        requireCreator(user,slug);
        require(id!=user,"Нельзя удалить создателя карточки");
        repository.revoke(slug,id);
        return new Access(true,repository.coowners(slug),repository.contacts(slug));
    }

    static Document find(List<Document> docs,String slug) {
        return docs.stream().filter(d->d.slug().equals(slug)).findFirst()
                .orElseThrow(()->new NotFoundException("Карточка недоступна"));
    }

    @Transactional
    public Document save(long owner, Document d, String action) {
        require(d.card()!=null && Set.of("save","publish","hide").contains(action),"Проверьте запрос");
        if (d.slug()==null || d.slug().isEmpty()) {
            String slug=UUID.randomUUID().toString();
            if(d.profileId()==null)repository.create(slug,owner);
            else {
                repository.create(slug,repository.profileCreator(owner,d.profileId(),d.card().organizer()));
                repository.attach(slug,d.profileId());
            }
            d=new Document(slug,1,false,d.card());
        } else {
            find(mine(owner),d.slug());
        }
        if ("publish".equals(action)) validate(d.card());
        if (!repository.update(owner,d,action))
            throw new ConflictException("Версия изменилась. Откройте свежий черновик перед сохранением");
        media.sync(d.slug(),owner,MediaService.references(d.card().photos(),d.card().logo()),action);
        return find(mine(owner),d.slug());
    }

    List<Hit> results(Query q,List<Double> bounds,List<String> slugs) {
        require(blank(q.direction()) || DIRECTIONS.contains(q.direction()),"Выберите направление");
        require(blank(q.preset()) || Set.of("today","tomorrow","evening","hour","custom").contains(q.preset()),"Выберите день");
        require(q.timeFrom()==null && q.timeTo()==null ||
                Set.of("today","tomorrow","evening").contains(Objects.toString(q.preset(),"")),"Для времени выберите день");
        require(!"distance".equals(q.sort()) || point(q.lat(),q.lon()),"Выберите точку для сортировки по расстоянию");
        require(blank(q.sort()) || Set.of("time","price","distance").contains(q.sort()),"Выберите сортировку");
        require(blank(q.unit()) || Set.of("person","group","visit").contains(q.unit()),"Проверьте единицу цены");
        require(blank(q.mode()) || Set.of("fixed_start","open_window","timed_entry").contains(q.mode()),"Проверьте режим посещения");
        require(blank(q.preset()) || "custom".equals(q.preset()) || q.from()==null && q.until()==null,
                "Выберите день или свой интервал");
        require(q.radius()==null && q.lat()==null && q.lon()==null || point(q.lat(),q.lon())
                && (q.radius()==null || q.radius()>=0),"Выберите точку для радиуса");
        require(q.from()==null || q.until()==null || q.from().isBefore(q.until()),"Проверьте интервал");
        require(!"custom".equals(q.preset()) || q.from()!=null && q.until()!=null,"Укажите начало и конец интервала");
        require((q.age()==null || q.age()>=0) && (q.maxPrice()==null || q.maxPrice()>=0),"Проверьте возраст и цену");
        require(slugs==null || slugs.size()<=50,"Слишком много карточек");
        var area=MapArea.parse(bounds);
        var docs=live().stream().filter(d->(slugs==null||slugs.contains(d.slug()))
                && d.card().venues().stream().anyMatch(area::contains)).toList();
        var matches=search(docs,q,now(),q.lat()==null?null:v->distance(q.lat(),q.lon(),v));
        return area.sample(docs,matches);
    }
}
