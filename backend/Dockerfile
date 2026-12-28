# Stage 1: Build with Maven and Eclipse Temurin Java 21 JDK
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Copy Maven descriptor and source code
COPY pom.xml .
COPY src ./src

# Build the Spring Boot executable JAR
RUN mvn clean package -DskipTests

# Stage 2: Minimal runtime with Eclipse Temurin Java 21 JRE
FROM eclipse-temurin:21-jre
WORKDIR /app

# Create a non-root user to run the application
RUN groupadd --system app && useradd --system --gid app --home-dir /app app \
    && mkdir -p /app/uploads \
    && chown -R app:app /app

# Copy the built executable JAR from the build stage
COPY --from=build --chown=app:app /app/target/*.jar /app/app.jar

USER app

# Default HTTP port (Spring Boot binds to Render's PORT env var when provided)
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
