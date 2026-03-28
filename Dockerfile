FROM nginx:alpine
# Copy custom nginx configuration for Cloud Run
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy static frontend files to Nginx
COPY . /usr/share/nginx/html

# Expose port (Cloud Run defaults to 8080)
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
