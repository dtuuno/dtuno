# unoOnlineDevOps
Uno rewrite for DevOps course

## Setup

### Setting up .env
For a simple working setup, simply copy the .env.example file to .env

For production, please update the .env file with your own values. To generate a auth secret you can use openssl:
```bash
openssl rand -base64 32
```

### Running the project

Run the db in docker-compose:
```bash
docker-compose up -d db
cd dtuno
npm install --global npm@11.6.2
npm ci
npm run db:sync
npm run dev
```
