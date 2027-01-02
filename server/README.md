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
- The secrets of the app are the TMDB key, then the mailbox that sends its emails (address and password) and the name shown as responsible for the site on the page about personal data, with the address of the mailbox. The SMTP server is in `cinediary/compose.yaml`.
- `site run cinediary invite` prints the link that creates an account, for the owner as for a guest.
- `site run cinediary reset-password <email>` prints the link that lets someone choose a new password.

`sudo site` lists every command, and `sudo site status` sums up what runs.

## Updates

After a merge in `main`, the CI builds the image and publishes it on the GitHub registry, tagged `main` and with the id of the commit. The server looks for a new one every two minutes. So GitHub holds neither the address of the server nor a key to it.

This starts once the repository variable `PUBLISH_IMAGE` is `true`, and the package made public after its first publication.

The other images of the sites, such as their databases, and Caddy are updated every night at 5:00, within the version given by their tag.

A new version that does not get healthy within 90 seconds is replaced by the previous one. To go back by hand:

```sh
sudo site rollback cinediary            # to the previous version
sudo site rollback cinediary <commit>   # to a given one, by its full id
```

The version left is not installed again, but the next merge is. The server removes the unused versions after 3 days, and downloads them again when asked to go back to one.

Going back does not undo the changes made to the database by the newer version. If the old one cannot read it, restore the copy made just before the update.

## Backups

The app copies its database when it starts and every hour, in `/srv/sites/cinediary/backups`. The server then sends the copies every hour to an S3 storage with [restic](https://restic.net), encrypted before they leave: the last 24 hours, 30 days and 12 months are kept.

A cache in `/var/cache/restic` keeps the requests to the storage low: about 15 reads per backup, against several hundred without it. Backblaze B2 may refuse reads, and so backups, until midnight GMT once its daily cap is reached. The cache can be deleted, it is rebuilt by the next backup.

**The encryption password is shown once by `site backup-setup`. Without it, the copies of a lost server cannot be read.**

```sh
sudo site restore cinediary          # lists the copies on the server
sudo site restore cinediary <copy>   # puts one back, and keeps the replaced database
```

To check that the copies sent out of the server can be read and restored, without touching the site:

```sh
sudo site restore-test cinediary
```

It puts the last one in a second site, which has no address and no access to the internet, compares what both hold, then removes it. It takes about a minute, and 1 GB of free memory.

If the server is lost, install a new one, give `site backup-setup` the same storage and password, then:

```sh
sudo site recover cinediary          # fetches the last copies, and lists the older ones
sudo site restore cinediary <copy>
```

`sudo site recover cinediary <id>` fetches those of another date, up to 12 months back.

## Alerts

An email is sent when something breaks, and another once it works again. It goes through a free account on [Healthchecks.io](https://healthchecks.io): the server regularly tells it that all is well, and its silence raises the alert, even when the whole server is off.

| Check | Alert |
| --- | --- |
| Site en ligne | a site has not answered on its public HTTPS address for 4 minutes, or the server has been silent for 8 |
| Sauvegarde | nothing has reached the storage for 3 hours, a site has stopped copying its database, or the disk is 80% full |
| Mise à jour | a new version does not start, at once, or no version could be looked for in 24 hours |

An update or a restart is shorter than that, and sends nothing. The alert of an update ends with the next version that works, or with `site rollback`.

Create a read-write API key in the settings of the project, then:

```sh
sudo site alerts-setup
```

The key is only used to create the three checks, and can be deleted afterwards. `sudo site alerts-test` sends the three alerts again without breaking anything. They cover every site of the server, including those added later.

The sites are checked from the server itself: a problem on the way from the visitors to it, while it can still reach the internet, is not seen.

## Another address

Create the DNS record of the new address, wait until it answers, then add the site again with it: `sudo site add cinediary new.example.com server/cinediary`. The former address stops at once, with the links already sent, and everyone has to log in again.

## Another site

A site is a folder with:

- `compose.yaml`: its main service is named `app`, uses `${IMAGE}`, has a health check, and joins the external network `web` under an alias, without publishing any port: Docker opens the ports it publishes, whatever the firewall says
- `image`: the image to follow, with its tag
- `env.example`: the names of its secrets, which may be none
- `site.caddy`: how Caddy serves it, `HOST` being replaced by the subdomain

Then `sudo site add <name> <host> <folder>`. What it writes in its `backups` folder is sent out of the server too. The site has to renew the date of `backups/.last-success` after each copy: an alert is sent when it gets older than 3 hours. It must not copy an empty database: on a new server, this would hide the copies of the lost one. Its `restore` service puts a copy back, and its `count` service prints what the site holds, as lines of a name and a number, for `site restore-test`. The tag of its database must stay on a version that reads the same data, as it is updated on its own.
