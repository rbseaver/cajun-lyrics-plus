# Changelog

## [1.10.0](https://github.com/rbseaver/cajun-lyrics-plus/compare/v1.9.0...v1.10.0) (2026-12-13)

### Features

* guard /api/* with per-IP rate limits and an API key ([968293b](https://github.com/rbseaver/cajun-lyrics-plus/commit/968293b4709f4db32fa8e2015918b04cc0f820de))
* **web:** drop redundant back link from changelog page ([7b8847d](https://github.com/rbseaver/cajun-lyrics-plus/commit/7b8847d3d59554462652df56a95297248dd0d19c))

## [1.9.0](https://github.com/rbseaver/cajun-lyrics-plus/compare/v1.8.0...v1.9.0) (2026-12-06)

### Features

* **web:** add resources page and site navigation ([664c9ed](https://github.com/rbseaver/cajun-lyrics-plus/commit/664c9ed78dec979d9c3a012576873c3fdeab905a))

## [1.8.0](https://github.com/rbseaver/cajun-lyrics-plus/compare/v1.7.0...v1.8.0) (2026-12-05)

### Features

* **web:** add dedicated changelog page ([94669b1](https://github.com/rbseaver/cajun-lyrics-plus/commit/94669b131ee52d256fe0e4e4052ef67ad424e154))
* **web:** add lyric copy options ([a4d486c](https://github.com/rbseaver/cajun-lyrics-plus/commit/a4d486c315f2e5e1e323f6203568267cdd2ae5a1))

## [1.7.0](https://github.com/rbseaver/cajun-lyrics-plus/compare/v1.6.0...v1.7.0) (2026-11-18)

### Features

* add DeepL lyric translation ([dcb9542](https://github.com/rbseaver/cajun-lyrics-plus/commit/dcb95425bfb38f7158558d6d5dc1790ce6c1ca35))
* **web:** link footer version to changelog ([2896141](https://github.com/rbseaver/cajun-lyrics-plus/commit/2896141ff56a63b8a85e2369a86e6aeba6c49a0a))
* **web:** render changelog in app ([de80264](https://github.com/rbseaver/cajun-lyrics-plus/commit/de80264054c55108d63577ff614534278ee37d89))

### Bug Fixes

* **web:** use Render commit SHA in footer ([99ca182](https://github.com/rbseaver/cajun-lyrics-plus/commit/99ca18206d7c3b3fcc97f58a5f1230381b345d6a))

## [1.6.0](https://github.com/rbseaver/cajun-lyrics-plus/compare/v1.5.4...v1.6.0) (2026-10-25)

### Features

* **web:** show release version in footer ([66abca9](https://github.com/rbseaver/cajun-lyrics-plus/commit/66abca987406714114ca7a3aefc848bdecddd423))

### Bug Fixes

* **ci:** avoid duplicate run numbers in titles ([d49cc31](https://github.com/rbseaver/cajun-lyrics-plus/commit/d49cc31e6953b090ac2107984e6a585ab6233f7e))

## [1.5.4](https://github.com/rbseaver/cajun-lyrics-plus/compare/v1.5.3...v1.5.4) (2026-10-25)

### Bug Fixes

* **api:** validate search request inputs ([e0bd3e8](https://github.com/rbseaver/cajun-lyrics-plus/commit/e0bd3e83d42af96e1524aa2fde2f76ef0bfe1c22))

## [1.5.3](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.5.2...v1.5.3) (2026-10-25)

### Bug Fixes

* **api,web:** fetch selected lyrics by upstream ID ([953ff61](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/953ff6102bd77625fe25d6479ca4d553cfdd176a))

## [1.5.2](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.5.1...v1.5.2) (2026-10-25)

### Bug Fixes

* **web:** proxy api requests from vite preview ([9548d07](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/9548d0732243020a2ebbab332f0f6f3e13d0ff64))

## [1.5.1](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.5.0...v1.5.1) (2026-10-24)

### Bug Fixes

* **web:** change empty state text ([7660edf](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/7660edff0bf9e311f9541ae12fde2ad8a1342307))

## [1.5.0](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.4.1...v1.5.0) (2026-10-24)

### Features

* change app title and tagline ([5df458c](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/5df458c9716aabeab5b45264402f6a06ba0db3e9))
* **web:** show a musical favicon instead of vite default logo ([ae025ba](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/ae025bacc2f3b86ec4ab05735bbe3c4f81e7552e))

### Bug Fixes

* **ci:** match dind mtu to runner network and cap image build at 5m ([d61f6d8](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/d61f6d84f737f3d6806adcc016b27a8fd0f713c3))

## [1.4.1](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.4.0...v1.4.1) (2026-10-24)

### Bug Fixes

* **api,web:** never serve a different song than requested ([a2b3ce5](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/a2b3ce5d9486736a98839d794e772eb6149f2ea2))

## [1.4.0](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.3.0...v1.4.0) (2026-10-23)

### Features

* **api:** stamp matched language on lyric results ([9e4996f](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/9e4996f62d4bc739da3aede371aa22337ba0a560))
* **web:** show matched language on lyric card ([a462453](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/a4624534823f422bbfa065767baee2c1ea433056))

## [1.3.0](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.2.0...v1.3.0) (2026-10-22)

### Features

* **api:** search regional French languages by default ([c70b72f](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/c70b72f6bda30f68a8e953772797a248e67b5c9c))
* **web:** move language selection behind advanced search ([eda0ff8](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/eda0ff87d55124ebff2391d4465f43eb3a9dd53d))

## [1.2.0](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/compare/v1.1.0...v1.2.0) (2026-10-11)

### Features

* **api:** add /health endpoint for container probes ([07e1267](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/07e12678ff568cf026c7c6e1014023cb9f01190b))

### Bug Fixes

* **api:** gate https redirection on development only ([8821d8c](https://gitlab.com/rbseaver/cajun-lyrics-plus/-/commit/8821d8c51816df722e0ad339ecd7c67a3ff60d22))

All notable changes to this project will be documented in this file. See [Conventional Commits](https://www.conventionalcommits.org/) for commit guidelines.

## [1.1.0](https://gitlab.com/rbseaver/cajun-lyrics-plus/compare/v1.0.0...v1.1.0) (2026-09-04)


### Features

* **languages:** add support for Acadian French search ([46d5a5a](https://gitlab.com/rbseaver/cajun-lyrics-plus/commit/46d5a5a011a406110f8b1aa0bb192286734336b4))


### Bug Fixes

* correct image in Dockerfile ([b29ad22](https://gitlab.com/rbseaver/cajun-lyrics-plus/commit/b29ad221e8c640e2145f3cc1a7b776c917717b6e))
* fix artist-lyric spacing in search results ([bc2bb28](https://gitlab.com/rbseaver/cajun-lyrics-plus/commit/bc2bb28b8b2c5028b543e19ac2aba47c56e225a1))

## [1.0.0](https://gitlab.com/rbseaver/cajun-lyrics-plus/compare/v0.0.0...v1.0.0) (2026-09-02)


### Features

* add search endpoint and multi-result selection workflow to API and UI ([aeab1f9](https://gitlab.com/rbseaver/cajun-lyrics-plus/commit/aeab1f96dd964365ee1e79ea9df5a8e47e033df5))
* add ability to search by language
* add api and controller to return lyrics
* add extension method to check for null or empty before adding to a collection
* add Swagger/Scalar support for api docs
* **api:** add CORS policy for React dev server
* **api:** redirect root path to Scalar docs and enable launchUrl
* **config:** add HttpClientOptions and centralize base URL
* **controller:** implement basic error handling
* make request fields nullable, update querystring builder, simplify response mock in test
* **models:** add LyricLanguage smart enum for language filtering
* package app in docker container
* refactor API client and improve test coverage
* **web:** scaffold React frontend with Vite and TypeScript

### Bug Fixes

* read response as byte array to workaround server misconfiguration
* register dependencies, remove unused boilerplate controller
* **test:** add includeLyric param to BuildLyricResults
