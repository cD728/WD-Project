#!/bin/bash

docker volume create mongo
docker run --rm -p 27017:27017 -v mongo:/data/db --name mongo mongo
