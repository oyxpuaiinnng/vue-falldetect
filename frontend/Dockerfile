# 前端：Nginx 静态服务
FROM nginx:alpine

# 删除默认配置（可选）
RUN rm /etc/nginx/conf.d/default.conf

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/

# 复制静态文件到 Nginx 根目录
COPY . /usr/share/nginx/html

# 暴露 HTTP 服务端口
EXPOSE 80

# Nginx 默认会以守护进程方式运行，此处保持默认
