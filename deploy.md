# Deploy
(Assuming 2 EC2 instances)

## Setup: 2 instances
| Security Group | Inbound Rules |
| --- | --- |
| Instance A | 22 (your IP), 80 (0.0.0.0/0), 443 (0.0.0.0/0), 6379 (Instance B's private IP or Instance B's security group) |
| Instance B | 22 (Instance A's private IP only) |

## Install node 24 (both machines)
```
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 24
```

## Install redis6
```
sudo dnf install -y redis6
sudo systemctl enable redis6
sudo systemctl start redis6
```
## Configure Redis to listen on private network and set password:
Edit /etc/redis6/redis6.conf:
```
#Change bind from 127.0.0.1 to 0.0.0.0 (or the instance's private IP)
bind 0.0.0.0
requirepass your_long_password_here
```
Restart:
```
sudo systemctl restart redis6
```
## Deploy Fastify + React
Assume the project directory structure is:
```
project/
├── src/          # Fastify backend
├── web/          # React frontend
├── package.json
└── ...
```
Build and run on Instance A (FOR THE LOVE OF GOD PLEASE SETUP .env):
```
cd /path/to/project
npm install
npx prisma contract emit    # replaces `prisma generate`
npx prisma db init          # creates the tables and signs the database
npm run build        # builds Fastify (and possibly React)
cd web && npm install && npm run build   # builds React to web/dist
cd ..

# Use PM2 to keep Fastify alive
npm install -g pm2
pm2 start npx --name fastify-api -- tsx src/api.ts
pm2 startup && pm2 save
```
##Nginx reverse proxy + static files
Install nginx:
```
sudo dnf install -y nginx
sudo systemctl enable nginx
```

Configure /etc/nginx/conf.d/app.conf:
```
server {
    listen 80;
    server_name your-domain-or-ip;

    # React static files
    root /path/to/project/web/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API reverse proxy to Fastify
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```
Validate and reload:
```
sudo nginx -t && sudo systemctl reload nginx
```

## Configure Worker
- install node.js
- deploy code and run worker
```
cd /path/to/project
npm install
npm run build
pm2 start npx --name worker -- tsx src/worker.ts
pm2 startup && pm2 save
```

## Font installation
Install fonts on Amazon Linux 2023 worker instance as follows:
```
sudo dnf install fontconfig dejavu-sans-mono-fonts
sudo fc-cache -f
#verify the font is installed:
fc-list | grep -i "DejaVu Sans Mono"
```
If not then it resorts to tofu font
![adwda](assets/tofu.png) 

## Lastly
If you have read to this, good work! Try out in the website http://18.141.181.56/, using this credential:
```
email: trie@example.com
password: 123456789
```