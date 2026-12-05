# Changelog

## [0.4.2](https://github.com/dtuuno/dtuno/compare/v0.4.1...v0.4.2) (2026-12-05)


### Bug Fixes

* update vulnerability and fix standard endpoint on register user ([889070d](https://github.com/dtuuno/dtuno/commit/889070de7020b7a8cef1d290bb642eaa761b15b9))
* update vulnerability and fix standard endpoint on register user ([ccf53f1](https://github.com/dtuuno/dtuno/commit/ccf53f1865ee56e31ce530917f26ea3222cd3e36))

## [0.4.1](https://github.com/dtuuno/dtuno/compare/v0.4.0...v0.4.1) (2026-11-30)


### Bug Fixes

* leave lobby on sign out ([cc81732](https://github.com/dtuuno/dtuno/commit/cc81732c09a96068b18e6ec838984d3c22d27e7e))
* leave lobby on sign out ([0caee2c](https://github.com/dtuuno/dtuno/commit/0caee2cd21ae4fdc0ba8c34b2b8921c33e8edfa2))

## [0.4.0](https://github.com/dtuuno/dtuno/compare/v0.3.2...v0.4.0) (2026-11-26)


### Features

* npm audit ([b577589](https://github.com/dtuuno/dtuno/commit/b57758901029bdae23cdd2102e0c35235b00b825))


### Bug Fixes

* check socket tokens include a newly joined lobby ([66dd652](https://github.com/dtuuno/dtuno/commit/66dd652b621489d063fcb97ee453e99e24dcdacc))
* notify all sockets about lobby list changes ([88c79f4](https://github.com/dtuuno/dtuno/commit/88c79f46a03581a7d3de5d05f08c4afc0c0e113c))
* remove npm from runtime image ([c896b0e](https://github.com/dtuuno/dtuno/commit/c896b0e9cabb9272a320b16d4bee68eab08d72e3))
* upgrade next to 16.4.6 for critical security advisory ([a6b68a4](https://github.com/dtuuno/dtuno/commit/a6b68a4118f34fe436e4e5073456ade69b9774c9))

## [0.3.2](https://github.com/dtuuno/dtuno/compare/v0.3.1...v0.3.2) (2026-11-26)


### Bug Fixes

* Down all containers before up to force a fresh creation on them ([64f1348](https://github.com/dtuuno/dtuno/commit/64f13486d5c2f0a1407fa8220d545b5411b3b7b7))
* Down all containers before up to force a fresh creation on them ([ddc727f](https://github.com/dtuuno/dtuno/commit/ddc727fd54f24f7924f1e81f00b28e3a555b4a35))

## [0.3.1](https://github.com/dtuuno/dtuno/compare/v0.3.0...v0.3.1) (2026-11-26)


### Bug Fixes

* caddyfile ([070b8a9](https://github.com/dtuuno/dtuno/commit/070b8a9f4aa93fffac522bfe7bc0a9d132ace2bd))
* caddyfile ([5854420](https://github.com/dtuuno/dtuno/commit/5854420d04453bccfc27b79b2b889827467f398f))

## [0.3.0](https://github.com/dtuuno/dtuno/compare/v0.2.4...v0.3.0) (2026-11-26)


### Features

* add authorization tests for game endpoints ([04cae4a](https://github.com/dtuuno/dtuno/commit/04cae4abe23b9493e0636e1339c1f4ffe81d3283))
* add authorization tests for lobby endpoints ([f018440](https://github.com/dtuuno/dtuno/commit/f018440e0904ea92fcc6c2685fb2beab19770bb4))
* added to many request message ([7b81245](https://github.com/dtuuno/dtuno/commit/7b812452baa82d97dbe65fe10566e7e7bc5c1460))
* Enable caddy on prod ([6838da0](https://github.com/dtuuno/dtuno/commit/6838da052601623783cc083b4efd85a6f050f460))
* Enable HTTPS through caddy proxy (docker only) and harden cookies ([fd94af2](https://github.com/dtuuno/dtuno/commit/fd94af2a12004af038a4dd6d27b59bb548678747))
* rate limiting in the proxy ([c8f7017](https://github.com/dtuuno/dtuno/commit/c8f7017ea7f76466f03dc26810da32eaab40bc01))
* real publish-subscribe ([8ab05fa](https://github.com/dtuuno/dtuno/commit/8ab05faaa9ef18cabc481264f8fff81808cb0070))
* real publish-subscribe ([0418185](https://github.com/dtuuno/dtuno/commit/04181859d0c8c058762a20abfdab9f1d1134910a))
* reject repeated and username-based passwords ([3bc807d](https://github.com/dtuuno/dtuno/commit/3bc807d62e1655085bb6b3226816e637b66bbb92))
* require 15-128 character passwords ([eaf1dc0](https://github.com/dtuuno/dtuno/commit/eaf1dc0645d881d67558ce5382e02e89cbbf9dad))
* show password requirements on register form ([6c77421](https://github.com/dtuuno/dtuno/commit/6c7742162090d271fb50214868e2e022c329fd4b))


### Bug Fixes

* ci runs migrate instead of sync ([a8ae6b3](https://github.com/dtuuno/dtuno/commit/a8ae6b3f617aca9cd895eb2dda29ffd9de69fbd5))
* ci runs migrate instead of sync ([0090aab](https://github.com/dtuuno/dtuno/commit/0090aabf7d45b1c1f9960e82241eed6ec6b99463))
* match login page to app theme ([d7082f4](https://github.com/dtuuno/dtuno/commit/d7082f45cb303dcae127a57b9756b078b4d6100e))

## [0.2.4](https://github.com/dtuuno/dtuno/compare/v0.2.3...v0.2.4) (2026-11-12)


### Bug Fixes

* block illegal number card plays ([7fb717f](https://github.com/dtuuno/dtuno/commit/7fb717f7591030b43d173f5ed5a7ac3a0164faf9))
* block illegal number card plays ([3079dd1](https://github.com/dtuuno/dtuno/commit/3079dd123e0ca5b716af20a6edc396f967b52dff))

## [0.2.3](https://github.com/dtuuno/dtuno/compare/v0.2.2...v0.2.3) (2026-11-12)


### Bug Fixes

* allow 130.225.170.80 as a dev origin ([df2ca2c](https://github.com/dtuuno/dtuno/commit/df2ca2cdfac16388b780043a6081b91b7c11d4e0))
* deploy keeps only the 5 newest old images on the server ([a2569a4](https://github.com/dtuuno/dtuno/commit/a2569a49e80410793bdd4d5ba316ea4c8c797a65))
* end turn button now gets bigger when it is your turn and flashes ([4cc1686](https://github.com/dtuuno/dtuno/commit/4cc168695e6372136b53af5c1712b04c2e3c3b45))
* game no longer starts with a wild card on the discard pile ([4a585b3](https://github.com/dtuuno/dtuno/commit/4a585b37556f02305f297f001752671dd652de14))
* opponents are now seated in turn order ([d1638f9](https://github.com/dtuuno/dtuno/commit/d1638f9e71b94f7f03c0a46239d2a55bc8cd7e33))
* wild and +4 cards now show their chosen color ([3529747](https://github.com/dtuuno/dtuno/commit/352974791e93858cce736a7c2d314c15ff3e04a6))
* wild cards reset to black when the deck is reshuffled ([2e918c3](https://github.com/dtuuno/dtuno/commit/2e918c33f0e578f3f9ff8d17f83ed61553c6ebc4))
* your turn pop-up is now bigger and flashier ([415533a](https://github.com/dtuuno/dtuno/commit/415533a4b42d24c30ff64129caf70a7c52b56990))

## [0.2.2](https://github.com/dtuuno/dtuno/compare/v0.2.1...v0.2.2) (2026-11-12)


### Bug Fixes

* allow 130.225.170.80 as a dev origin ([df2ca2c](https://github.com/dtuuno/dtuno/commit/df2ca2cdfac16388b780043a6081b91b7c11d4e0))
* deploy keeps only the 5 newest old images on the server ([a2569a4](https://github.com/dtuuno/dtuno/commit/a2569a49e80410793bdd4d5ba316ea4c8c797a65))
* end turn button now gets bigger when it is your turn and flashes ([4cc1686](https://github.com/dtuuno/dtuno/commit/4cc168695e6372136b53af5c1712b04c2e3c3b45))
* game no longer starts with a wild card on the discard pile ([4a585b3](https://github.com/dtuuno/dtuno/commit/4a585b37556f02305f297f001752671dd652de14))
* opponents are now seated in turn order ([d1638f9](https://github.com/dtuuno/dtuno/commit/d1638f9e71b94f7f03c0a46239d2a55bc8cd7e33))
* wild and +4 cards now show their chosen color ([3529747](https://github.com/dtuuno/dtuno/commit/352974791e93858cce736a7c2d314c15ff3e04a6))
* wild cards reset to black when the deck is reshuffled ([2e918c3](https://github.com/dtuuno/dtuno/commit/2e918c33f0e578f3f9ff8d17f83ed61553c6ebc4))
* your turn pop-up is now bigger and flashier ([415533a](https://github.com/dtuuno/dtuno/commit/415533a4b42d24c30ff64129caf70a7c52b56990))

## [0.2.1](https://github.com/dtuuno/dtuno/compare/v0.2.0...v0.2.1) (2026-11-12)


### Bug Fixes

* Update next.config.ts ([c7c1897](https://github.com/dtuuno/dtuno/commit/c7c1897bb1a397616e3ca251c57f4c7c17561de4))
* Update next.config.ts ([7ca4d80](https://github.com/dtuuno/dtuno/commit/7ca4d80b129061dfde992c911ff977e9c10059cc))

## [0.2.0](https://github.com/dtuuno/dtuno/compare/v0.1.0...v0.2.0) (2026-11-12)


### Features

* dot ([f941ef6](https://github.com/dtuuno/dtuno/commit/f941ef680aa5367f279b34b8cc8e3164c60b799d))

## [0.1.0](https://github.com/dtuuno/dtuno/compare/v0.0.1...v0.1.0) (2026-11-05)


### Features

* Added release please workflow ([16e3ae2](https://github.com/dtuuno/dtuno/commit/16e3ae233b3327a3c65611f8770269ed2aeb7d39))
* Added release please workflow ([ef5137e](https://github.com/dtuuno/dtuno/commit/ef5137e6e5c09b1ffaad80870120190221f6277c))
* Added some more functions for uno ([3b34162](https://github.com/dtuuno/dtuno/commit/3b34162d3de2901ade4d78ca1df2ed72117f96f3))
* Added some more functions for uno ([b9f7bf3](https://github.com/dtuuno/dtuno/commit/b9f7bf3e0d30dc5f33e6f4b7f953450ee8c4ec8b))


### Bug Fixes

* fixed lint error ([7d62264](https://github.com/dtuuno/dtuno/commit/7d622645252bb463b76fc18854a5f1ed230c6cc3))
* Updated env examples to be correct ([dd07691](https://github.com/dtuuno/dtuno/commit/dd0769131a1fe1f5c595d8d011d97ce27d814663))
