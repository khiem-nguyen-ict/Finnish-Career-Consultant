#!/usr/bin/env bash

run_sed () {
  sed -i '' "$1" "$2" 2>/dev/null || sed -i "$1" "$2"
}

# 1. Define the path to your .env file
ENV_FILE=".env.production"

# 2. Check if the file exists
if [ ! -f "$ENV_FILE" ]; then
    echo "❌ Error: Environment file $ENV_FILE not found!"
    exit 1
fi

# 3. Load, strip comments, and remove hidden \r (Carriage Returns)
export $(grep -v '^#' "$ENV_FILE" | sed 's/\r$//' | xargs)

# 4. Optional: Verify variables are loaded
if [ -z "$FTP_PASS" ]; then
    echo "❌ Error: FTP_PASS is empty. Please check your .env file."
    exit 1
fi

echo "✅ Environment loaded successfully for user: $FTP_USER"

# Local folders
LOCAL_ASSETS_DIR="./dist/assets"
LOCAL_ROOT_DIR="./dist"
# FTP credentials
echo "🚀 Starting deployment to $FTP_HOST with user $FTP_USER"

# Remote directories
REMOTE_ASSETS_DIR="/assets"
REMOTE_SERVER_DIR="/api"
REMOTE_ROOT_DIR="/"

# Local directories
LOCAL_ASSETS_DIR="./dist/assets"
LOCAL_ROOT_DIR="./dist"

BUILD=$(date +"%Y%m%d%H%M%S")
API_VERSION="v$APP_VERSION.$BUILD"

echo "🏗️ Buidling frontend package..."

for file in ./*.json; do
  [ -f "$file" ] || continue   # skip if no match
  echo "📄 Processing Package JSON file: $file"
  run_sed "s|\"version\": \"0.0.0\"|\"version\": \"$APP_VERSION\"|g" "$file"
done

npm run build

# -------------------------------
# Step 1: Delete remote /assets contents
# -------------------------------
echo "🗑️ Deleting remote assets folder: $REMOTE_ASSETS_DIR ..."

lftp -u "$FTP_USER","$FTP_PASS" "$FTP_HOST" <<EOF
set ftp:passive-mode on
set ssl:verify-certificate no
cd $REMOTE_ASSETS_DIR
rm -f *
bye
EOF

# -------------------------------
# Step 2: Upload assets
# -------------------------------
echo "📤 Uploading new assets to $REMOTE_ASSETS_DIR ..."

lftp -u "$FTP_USER","$FTP_PASS" "$FTP_HOST" <<EOF
set ftp:passive-mode on
set ssl:verify-certificate no
mirror -R --only-newer --verbose $LOCAL_ASSETS_DIR $REMOTE_ASSETS_DIR
bye
EOF

# -------------------------------
# Step 3: Upload root files (exclude assets)
# -------------------------------
echo "📂 Uploading root files (excluding assets) to $REMOTE_ROOT_DIR ..."

lftp -u "$FTP_USER","$FTP_PASS" "$FTP_HOST" <<EOF
set ftp:passive-mode on
set ssl:verify-certificate no
mirror -R --only-newer --exclude assets --verbose $LOCAL_ROOT_DIR $REMOTE_ROOT_DIR
bye
EOF

# -------------------------------
# Server
# -------------------------------
echo "⚙️ Preparing to upload server files..."

# -------------------------------
# Step 4: Delete remote api dir
# -------------------------------
echo "🗑️ Clearing remote server directory: $REMOTE_SERVER_DIR ..."

lftp -u "$FTP_USER","$FTP_PASS" "$FTP_HOST" <<EOF
set ftp:passive-mode on
set ssl:verify-certificate no
cd $REMOTE_SERVER_DIR
glob -a rm -r *
bye
EOF

echo "🏗️ Building backend files..."

# Remove everything inside build
rm -rf ./build/*

# Copy all files from api to build
cp -r ./api/. ./build/

find build -type f -name "*.php" | while read -r file; do
  echo "📄 Processing PHP file: $file"
  run_sed "s|GEMINI_API_KEY|$GEMINI_API_KEY|g" "$file"
  run_sed "s|\"API_VERSION\"|\"$API_VERSION\"|g" "$file"
done

# -------------------------------
# Step 5: Upload from dist to remote
# -------------------------------
echo "🚀 Uploading server files from ./build to $REMOTE_SERVER_DIR ..."

lftp -u "$FTP_USER","$FTP_PASS" "$FTP_HOST" <<EOF
set ftp:passive-mode on
set ssl:verify-certificate no

mirror -R \
  --delete \
  --parallel=5 \
  --verbose \
  --exclude-glob "*.sh" \
  ./build $REMOTE_SERVER_DIR

bye
EOF

echo "🎉 All deployments completed successfully!"
