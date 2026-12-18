# TEMPLATE: standard targets for 42 MiniLibX projects (task 07).
# Merge into the project's Makefile; keep its own NAME, SRC, CFLAGS and rules.
# Reference implementations: mlrcbsousa/fract-ol, mlrcbsousa/cub3d.

# --- MiniLibX: pinned fetch, overridable ------------------------------------
MLX_DIR	?= mlx
MLX_REPO	= https://github.com/42Paris/minilibx-linux.git
MLX_REF	= f07d00f07c5c652223f505b526f84dab73cf2598
IMAGE		= ghcr.io/mlrcbsousa/minilibx:latest

ifeq (${UNAME}, Linux)
MLX_LIB	= ${MLX_DIR}/libmlx.a
LINKS 	+= -L${MLX_DIR} -lmlx -lbsd -lXext -lX11
INC 		+= -I${MLX_DIR}
CFLAGS	+= -std=gnu17          # GCC 15 defaults to C23; MiniLibX hooks need C17
endif

%.o:%.c | ${MLX_LIB}                   # objects wait for MiniLibX (order-only)

${MLX_DIR}:
	git clone --quiet ${MLX_REPO} ${MLX_DIR}
	git -C ${MLX_DIR} checkout --quiet ${MLX_REF}

${MLX_DIR}/libmlx.a: | ${MLX_DIR}
	${MAKE} -C ${MLX_DIR} CFLAGS="-O3 -I. -std=gnu17" > /dev/null 2>&1 \
		|| ${MAKE} -C ${MLX_DIR} > /dev/null

# --- Standard targets ---------------------------------------------------------
help:                 ## list targets
run: ${NAME}          ## build and open the default scene/args
test: ${NAME}         ## scripts/test.sh: argument checks + headless render smoke
	./scripts/test.sh ./${NAME}
screenshots: ${NAME}  ## scripts/screenshots.sh: docs/assets/*.png + *.gif via mlx-shot
	./scripts/screenshots.sh ./${NAME} docs/assets

docker:               ## build + test with only Docker installed
	docker run --rm -v "$$PWD:/src" ${IMAGE} sh -c \
		'make MLX_DIR=/opt/minilibx-linux && make test MLX_DIR=/opt/minilibx-linux'

docker-shots:         ## render docs/assets inside the image
	docker run --rm -v "$$PWD:/src" ${IMAGE} \
		make screenshots MLX_DIR=/opt/minilibx-linux

web:                  ## browser demo (web/dist), if web/ exists
	cd web && npm ci && npm run build

docs: web             ## Fumadocs site in site/ (docs + demo at /demo/), see templates/docs-fumadocs
	cd website && npm ci && npm run build
	rm -rf site && cp -r website/out site

docs-serve: web       ## live-reload docs at http://localhost:3000
	cd website && npm ci && npm run dev

e2e: docs             ## Playwright against the built site (SITE_URL=... for the live one)
	cd web && npx playwright test

# fclean removes only the locally fetched copy, never a shared MLX_DIR:
#	${RM} -r mlx site web/dist website/out website/.next
