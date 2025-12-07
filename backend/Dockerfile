#stage 1: Build image
FROM node:18-alpine AS build

#set working directory
WORKDIR /app

#copy package.json and install dependencies
COPY package*.json ./
RUN npm install

#copy the rest of the application code
COPY . .

#expose the application port
EXPOSE 5000

#start the application
CMD ["npm", "start"]