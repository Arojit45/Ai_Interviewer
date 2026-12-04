package com.getsetskilled.mockinterview.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String CANDIDATE_HEADER_SCHEME = "CandidateIdHeader";

    @Bean
    public OpenAPI mockInterviewOpenApi(AppProperties appProperties) {
        String headerName = appProperties.security().candidateHeaderName();
        return new OpenAPI()
                .info(new Info()
                        .title("AI Voice Mock Interview API")
                        .version("v1")
                        .description("Modular monolith REST API for AI-powered voice mock interviews, "
                                + "transcript persistence, durable asynchronous Gemini evaluation, and reporting."))
                .addSecurityItem(new SecurityRequirement().addList(CANDIDATE_HEADER_SCHEME))
                .components(new Components()
                        .addSecuritySchemes(CANDIDATE_HEADER_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.HEADER)
                                .name(headerName)
                                .description("Demo candidate identity header used for session ownership isolation.")));
    }
}
