.PHONY: install dev build test lint clean docker-up docker-down

install:
	npm install

dev:
	npm run dev

build:
	npm run build

test:
	npm run test

lint:
	npm run lint

clean:
	rm -rf node_modules api/node_modules web/node_modules
	rm -rf api/dist web/dist

docker-up:
	docker-compose up --build

docker-down:
	docker-compose down

docker-clean:
	docker-compose down -v
	docker system prune -f
