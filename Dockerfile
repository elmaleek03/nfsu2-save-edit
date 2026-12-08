# nfsu2save — static site, no backend.
# nginx-unprivileged runs as uid 101 and listens on 8080 (no root needed).
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY --chown=101:101 nginx.conf /etc/nginx/conf.d/default.conf

# The app is four files plus the banner logo, the self-hosted font pair and
# the sliced car art.
COPY --chown=101:101 index.html styles.css core.js widebody.js car-art.js app.js favicon.svg logo-bga.png /usr/share/nginx/html/
COPY --chown=101:101 fonts /usr/share/nginx/html/fonts
COPY --chown=101:101 car-art /usr/share/nginx/html/car-art

EXPOSE 8080
