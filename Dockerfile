FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html styles.css styles-extra.css app.js /usr/share/nginx/html/
COPY maps /usr/share/nginx/html/maps
EXPOSE 80
