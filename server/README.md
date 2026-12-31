# Server

One small Ubuntu server hosts several sites, each on its own subdomain, with Docker Compose and [Caddy](https://caddyserver.com). Caddy gets and renews the HTTPS certificates by itself, and a site is a folder with a few lines of configuration. There is no control panel to update or to protect.

Nothing here names the real server or domain: `example.com` stands for it.

## Installation

Needs Ubuntu 26.04, a user who logs in with an SSH key and can use `sudo`, and a DNS `A` record for each subdomain that points to the server.

```sh
git clone https://github.com/Alexandre-Remaud/cine-diary.git
cd cine-diary
sudo server/setup.sh
sudo site add cinediary cine.example.com server/cinediary
sudo site backup-setup
sudo site run cinediary invite
```

- `setup.sh` can be run again at any time. It only lets SSH keys in, never `root`, opens the ports of SSH and of the web, installs the security updates every night, with a restart at 4:30 when one needs it, and starts Caddy. It refuses to run without an SSH key, which would lock everyone out.
- `site add` asks for the secrets of the site, and keeps them in a file that only `root` can read. Run it again after a change in the folder of the site.
- The secrets of CineDiary are the TMDB key, then the mailbox that sends its emails (address and password) and the name shown as responsible for the site on the page about personal data, with the address of the mailbox. The SMTP server is in `cinediary/compose.yaml`.
- `site run cinediary invite` prints the link that creates an account, for the owner as for a guest.
- `site run cinediary reset-password <email>` prints the link that lets someone choose a new password.

`sudo site` lists every command, and `sudo site status` sums up what runs.

## Updates

After a merge in `main`, the CI builds the image and publishes it on the GitHub registry, tagged `main` and with the id of the commit. The server looks for a new one every two minutes. So GitHub holds neither the address of the server nor a key to it.

This starts once the repository variable `PUBLISH_IMAGE` is `true`, and the package made public after its first publication.

A new version that does not get healthy within 90 seconds is replaced by the previous one. To go back by hand:

```sh
sudo site rollback cinediary            # to the previous version
sudo site rollback cinediary <commit>   # to a given one, by its full id
```

The version left is not installed again, but the next merge is.

Going back does not undo the changes made to the database by the newer version. If the old one cannot read it, restore the copy made just before the update.

## Backups

The app copies its database when it starts and every hour, in `/srv/sites/cinediary/backups`. The server then sends the copies every hour to an S3 storage with [restic](https://restic.net), encrypted before they leave: the last 24 hours, 30 days and 12 months are kept.

**The encryption password is shown once by `site backup-setup`. Without it, the copies of a lost server cannot be read.**

```sh
sudo site restore cinediary          # lists the copies on the server
sudo site restore cinediary <copy>   # puts one back, and keeps the replaced database
```

If the server is lost, install a new one, give `site backup-setup` the same storage and password, then:

```sh
sudo site recover cinediary          # fetches the copies
sudo site restore cinediary <copy>
```

A `PING_URL=` line in `/etc/restic.env` calls that address after each successful backup, for a service that warns when the calls stop.

## Another site

A site is a folder with:

- `compose.yaml`: its main service is named `app`, uses `${IMAGE}`, has a health check, and joins the external network `web` under an alias, without publishing any port: Docker opens the ports it publishes, whatever the firewall says
- `image`: the image to follow, with its tag
- `env.example`: the names of its secrets, which may be none
- `site.caddy`: how Caddy serves it, `HOST` being replaced by the subdomain

Then `sudo site add <name> <host> <folder>`. What it writes in its `backups` folder is sent out of the server too.
