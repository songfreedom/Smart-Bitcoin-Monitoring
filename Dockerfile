# Build stage for React frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for building)
RUN npm install

# Copy source code
COPY . .

# Build the frontend (Vite)
RUN npm run build

# Production stage
FROM node:20-alpine AS production
WORKDIR /app

# Install native build tools for SQLite (better-sqlite3) and python for node-gyp
RUN apk add --no-cache python3 make g++ 

# Copy package files
COPY package*.json ./

# Install only production dependencies
# Disable cache to keep image small
RUN npm ci --only=production

# Copy built frontend from previous stage
COPY --from=frontend-builder /app/dist ./dist

# Copy backend source code and necessary files
COPY ./src ./src
COPY server.ts ./
COPY tsconfig.json ./

# Expose the port the app runs on
EXPOSE 3000

# Set environment to production
ENV NODE_ENV=production

# Command to run the application
# We use tsx to run the server.ts file directly in production
# In a real heavy-load scenario, compiling to JS first is better, but this works for Pi
CMD ["npx", "tsx", "server.ts"]
