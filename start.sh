#!/bin/bash

echo "🚀 Starting All Services..."
echo "================================="

start_container () {
  ID=$1
  NAME=$2

  echo "👉 Starting $NAME..."

  if docker start $ID > /dev/null 2>&1; then
    echo "✅ $NAME started successfully"
  else
    echo "❌ Failed to start $NAME (check container)"
  fi

  echo "---------------------------------"
}

# 🔹 Start Zookeeper FIRST
start_container bb769a827e4be3b551c714bac66e49827d48bc44a49988a58db352abdadcf9ad "Zookeeper"

# 🔹 Then Kafka
start_container 233db961d9c38d8a95580220b84e5ae6087dfff8d4f5291cf82ed6d4549ff779 "Kafka"

# 🔹 Other Services (replace IDs if needed)
start_container 487ac92876c6 "Redis"
start_container 923c416baf72 "Postgres"
start_container 76248ebcf8a3 "pgAdmin"


echo "================================="
echo "🎉 All services started!"

# 🔥 Show running containers
echo "📦 Running containers:"
docker ps