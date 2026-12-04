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

    private static final String BEARER_AUTH_SCHEME = "BearerAuth";

    @Bean
    public OpenAPI mockInterviewOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("AI Voice Mock Interview API")
                        .version("v1")
                        .description("Modular monolith REST API for AI-powered voice mock interviews, "
                                + "JWT user authentication, transcript persistence, durable asynchronous Gemini evaluation, and reporting."))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_AUTH_SCHEME))
                .components(new Components()
                        .addSecuritySchemes(BEARER_AUTH_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT Bearer access token returned from /api/v1/auth/register or /api/v1/auth/login")));
    }
}
