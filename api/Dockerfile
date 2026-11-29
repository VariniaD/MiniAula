# Imagen oficial de Node.js
FROM node:24-bookworm-slim

# Carpeta de trabajo dentro del contenedor
WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias
RUN npm ci

# Copiar el codigo del backend
COPY . .

# Puerto utilizado por nuestra API
EXPOSE 3000

# Iniciar el servidor Express
CMD ["npm", "start"]