# syntax=docker/dockerfile:1
# Reusable build + headless-render image for 42 MiniLibX projects
# (cub3D, fract-ol, so_long, FdF, miniRT ...).
#
#   docker build -t minilibx .
#   docker run --rm -v "$PWD:/src" minilibx make
#   docker run --rm -v "$PWD:/src" minilibx mlx-shot out.png -- ./fractol Mandelbrot
#
# MiniLibX is built once at a pinned commit and installed system-wide, so
# projects that link with plain `-lmlx` just work. Its source tree stays at
# $MLX_DIR for projects that expect a local mlx/ folder (point MLX_DIR at it).
FROM ubuntu:24.04

ARG MLX_REF=f07d00f07c5c652223f505b526f84dab73cf2598

ENV DEBIAN_FRONTEND=noninteractive \
    MLX_DIR=/opt/minilibx-linux \
    PIPX_BIN_DIR=/usr/local/bin \
    PIPX_HOME=/opt/pipx

RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends \
        build-essential clang git ca-certificates \
        libx11-dev libxext-dev libbsd-dev zlib1g-dev \
        xvfb xauth xdotool imagemagick ffmpeg \
        valgrind pipx x11-utils \
    && rm -rf /var/lib/apt/lists/*

# MiniLibX, pinned by commit. Installed into /usr/local so `-lmlx` and
# <mlx.h> resolve with no extra flags. Its configure script picks the
# compiler; -std=gnu17 keeps GCC 15 (C23 by default) happy with its hooks.
ADD https://github.com/42Paris/minilibx-linux/archive/${MLX_REF}.tar.gz /tmp/mlx.tgz
RUN mkdir -p "$MLX_DIR" \
    && tar -xzf /tmp/mlx.tgz -C "$MLX_DIR" --strip-components=1 \
    && rm /tmp/mlx.tgz \
    && { make -C "$MLX_DIR" CFLAGS="-O3 -I. -std=gnu17" > /dev/null 2>&1 \
         || make -C "$MLX_DIR"; } \
    && install -m 644 "$MLX_DIR/libmlx.a" /usr/local/lib/ \
    && install -m 644 "$MLX_DIR/mlx.h" /usr/local/include/

# norminette (42 style checker). An optional `extra_ca` build secret lets the
# build work behind a TLS-intercepting proxy: --secret id=extra_ca,src=ca.pem
RUN --mount=type=secret,id=extra_ca \
    if [ -s /run/secrets/extra_ca ]; then \
        cat /etc/ssl/certs/ca-certificates.crt /run/secrets/extra_ca > /tmp/ca.pem; \
        export PIP_CERT=/tmp/ca.pem; fi \
    && pipx install --quiet norminette && rm -f /tmp/ca.pem

COPY bin/ /usr/local/bin/
WORKDIR /src
CMD ["make"]
