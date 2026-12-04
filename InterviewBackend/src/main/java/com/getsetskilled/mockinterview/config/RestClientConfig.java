package com.getsetskilled.mockinterview.config;

import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Bean(name = "geminiRestClient")
    public RestClient geminiRestClient(AppProperties appProperties) {
        int timeoutSeconds = Math.max(1, appProperties.gemini().timeoutSeconds());
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(Math.min(5, timeoutSeconds)));
        requestFactory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));

        return RestClient.builder()
                .baseUrl(appProperties.gemini().baseUrl())
                .requestFactory(requestFactory)
                .build();
    }
}
