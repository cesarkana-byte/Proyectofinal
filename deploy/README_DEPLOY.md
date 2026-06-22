# Despliegue en VPS, dominio, puerto 80 y SSL

## 1. Subir proyecto

```bash
scp PROYECTO_SEGURIDAD_AREQUIPA.zip usuario@IP_DE_TU_VPS:/var/www/
```

## 2. Preparar backend

```bash
cd /var/www
unzip PROYECTO_SEGURIDAD_AREQUIPA.zip
mv PROYECTO_SEGURIDAD_AREQUIPA seguridad_arequipa
cd seguridad_arequipa
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
```

## 3. Preparar frontend

```bash
cd /var/www/seguridad_arequipa/frontend
npm install
npm run build
```

## 4. Gunicorn

```bash
sudo cp /var/www/seguridad_arequipa/deploy/gunicorn_seguridad_arequipa.service /etc/systemd/system/gunicorn_seguridad_arequipa.service
sudo systemctl daemon-reload
sudo systemctl enable gunicorn_seguridad_arequipa
sudo systemctl start gunicorn_seguridad_arequipa
sudo systemctl status gunicorn_seguridad_arequipa --no-pager
```

## 5. Nginx puerto 80 y dominio

```bash
sudo cp /var/www/seguridad_arequipa/deploy/nginx_seguridad_arequipa.conf /etc/nginx/sites-available/seguridad_arequipa
sudo ln -s /etc/nginx/sites-available/seguridad_arequipa /etc/nginx/sites-enabled/seguridad_arequipa
sudo nginx -t
sudo systemctl reload nginx
```

## 6. SSL con Certbot

```bash
sudo apt update
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d tu-dominio.com -d www.tu-dominio.com
```

Con esto se evidencia VPS, dominio en puerto 80 y SSL activo.
