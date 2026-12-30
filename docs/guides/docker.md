# Run with Docker

Docker runs the editor and the compiler without Node, Arduino tools or macOS on your machine. It supports 64-bit ARM and x86. It is tested on macOS. Linux and Windows should work but have not been tried yet.

You need Docker with Compose 2.20 or later.

```sh
docker compose up --build --detach --wait
```

Open <http://127.0.0.1:4174/>. Use this address, not `localhost`, because the server accepts only this one. The first build downloads the Arduino toolchain and takes a few minutes. Later builds reuse it.

| Task                  | Command                                            |
| --------------------- | -------------------------------------------------- |
| Stop                  | `docker compose down`                              |
| Update after changes  | `docker compose up --build --detach --wait`        |
| Use another port      | `PORT=8080 docker compose up --detach --wait`      |
| Read logs             | `docker compose logs`                              |
| Check the setup works | `npm run test:container` (needs Node and `npm ci`) |

The app restarts with Docker until you stop it. Projects stay in the browser, separately for each port, so removing the containers does not delete them.

## How it is isolated

    browser -> 127.0.0.1:4174 -> gateway -> app (editor, compiler)
                                            no internet access

- **app** compiles sketches. It sits on an internal network with no route to the internet. It runs as an unprivileged user with a read-only file system, no capabilities, 1 GiB of memory, 2 CPUs and 256 processes. Builds write only to a 256 MiB temporary folder in memory.
- **gateway** passes bytes from the published port to the app. Docker cannot publish a port from an internal network.

Nothing from your computer is mounted. A sketch can include files from inside the container, which holds only Protoforge, the toolchain and the base system.

## Limits

- Compile only sketches you trust, and keep the port on 127.0.0.1. The server has no login.
- The image starts with the compiler off. Compose turns it on, because Compose also sets the limits above. Do not set `PROTOFORGE_LOCAL_BUILD=1` with a plain `docker run`.
- The image contains the GPL and LGPL Arduino toolchain. Building it for yourself is fine. Review the [license boundaries](../architecture.md#evidence-and-adoption-gates) before publishing an image.
