// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.common;

import org.lachikhins.zanatiymore.common.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import javax.net.ssl.*;
import java.io.*;
import java.net.*;
import java.util.Base64;
import static java.nio.charset.StandardCharsets.*;

@Service
public class MailDelivery {
    public static final String ADMIN="alpostch@yandex.ru";
    @Value("${SMTP_HOST:smtp.yandex.ru}") private String host;
    @Value("${SMTP_PORT:465}") private int port;
    @Value("${SMTP_USER:}") private String user;
    @Value("${SMTP_PASSWORD:}") private String password;

    private static String encode(String s){return Base64.getEncoder().encodeToString(s.getBytes(UTF_8));}
    private static boolean mailbox(String value){
        return value.matches("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+");
    }

    // Only implicit TLS. Never include server replies, credentials or message content in errors.
    public void send(String recipient,String subject,String body){
        if(!mailbox(user)||password.isBlank()||!mailbox(recipient))
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"Проверьте настройку почты и адрес получателя");
        var factory=(SSLSocketFactory)SSLSocketFactory.getDefault();
        try(var raw=new Socket()){
            raw.connect(new InetSocketAddress(host,port),5000);
            try(var ssl=(SSLSocket)factory.createSocket(raw,host,port,true)){
                ssl.setSoTimeout(9000);
                var params=ssl.getSSLParameters();
                params.setEndpointIdentificationAlgorithm("HTTPS");
                ssl.setSSLParameters(params);
                ssl.startHandshake();
                var smtp=new Session(new BufferedReader(new InputStreamReader(ssl.getInputStream(),US_ASCII)),
                        new OutputStreamWriter(ssl.getOutputStream(),US_ASCII));
                smtp.exchange(null,220);
                smtp.exchange("EHLO localhost",250);
                smtp.exchange("AUTH LOGIN",334);
                smtp.exchange(encode(user),334);
                smtp.exchange(encode(password),235);
                smtp.exchange("MAIL FROM:<"+user+">",250);
                smtp.exchange("RCPT TO:<"+recipient+">",250);
                smtp.exchange("DATA",354);
                String content=Base64.getMimeEncoder().encodeToString(body.getBytes(UTF_8));
                smtp.exchange("From: <"+user+">\r\nTo: <"+recipient+">\r\nSubject: =?UTF-8?B?"+encode(subject)+
                    "?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n"+
                    "Content-Transfer-Encoding: base64\r\n\r\n"+content+"\r\n.",250);
            }
        }catch(IOException ex){
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"Почта временно недоступна. Попробуйте позже");
        }
    }

    private record Session(BufferedReader in,Writer out){
        void exchange(String command,int expected)throws IOException{
            if(command!=null){out.write(command+"\r\n");out.flush();}
            String line;
            do{
                line=in.readLine();
                if(line==null||!line.startsWith(expected+""))throw new IOException();
            }while(line.startsWith(expected+"-"));
        }
    }
}
