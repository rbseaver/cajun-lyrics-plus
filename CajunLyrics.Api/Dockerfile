FROM node:22-bookworm-slim AS frontend-build
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src/CajunLyrics.Web
ARG APP_COMMIT
ARG RENDER_GIT_COMMIT=unknown
# Baked into the SPA bundle: the API key the browser sends as X-Api-Key.
# Render exposes service env vars as build args, so API_KEY covers both this
# and the runtime check when VITE_API_KEY is not set explicitly.
ARG VITE_API_KEY=
ARG API_KEY=
COPY package.json /src/package.json
COPY CHANGELOG.md /src/CHANGELOG.md
COPY CajunLyrics.Web/package*.json ./
RUN npm ci
COPY CajunLyrics.Web .
RUN APP_VERSION="$(node -p "require('/src/package.json').version")" && \
    APP_COMMIT="${APP_COMMIT:-${RENDER_GIT_COMMIT}}" && \
    VITE_APP_VERSION="${APP_VERSION}+sha.${APP_COMMIT}" VITE_API_KEY="${VITE_API_KEY:-${API_KEY}}" npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["CajunLyrics.Api/CajunLyrics.Api.csproj", "CajunLyrics.Api/"]
COPY ["CajunLyrics.Lib/CajunLyrics.Lib.csproj", "CajunLyrics.Lib/"]
RUN dotnet restore "./CajunLyrics.Api/CajunLyrics.Api.csproj"
COPY . .
COPY --from=frontend-build /src/CajunLyrics.Web/dist /src/CajunLyrics.Api/wwwroot
WORKDIR "/src/CajunLyrics.Api"
RUN dotnet publish "./CajunLyrics.Api.csproj" -c ${BUILD_CONFIGURATION} -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV ASPNETCORE_ENVIRONMENT=Docker
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
COPY --from=build /app/publish .
# The app is stateless, so it can run as the image's non-root user.
USER $APP_UID
ENTRYPOINT ["dotnet", "CajunLyrics.Api.dll"]