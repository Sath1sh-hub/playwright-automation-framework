# The image tag must match the @playwright/test version in package.json:
# it ships the matching browsers and their system libraries.
FROM mcr.microsoft.com/playwright:v1.66.0-noble

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV CI=true

# Pass credentials at run time: docker run --env-file .env ...
CMD ["npm", "test"]
