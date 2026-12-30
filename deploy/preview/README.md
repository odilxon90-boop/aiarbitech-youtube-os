# Offline Creator AI staging

The staging job serves the static preview only. It has no API proxy, database, login transport, OAuth client or publishing credentials. The preview server only binds to 127.0.0.1. Production hosting and DNS are outside this workflow.

## Local verification

From the repository root with Node 20.19+ in the 20.x line, Linux, Bash, GNU tar, flock and Git installed, run the following.

```sh
(cd frontend && npm ci && npm run build -- --mode clone-preview --base=/)
bash deploy/preview/test-release.sh
node deploy/preview/serve.mjs frontend/dist
```

The smoke test checks hashed assets, closed API and privileged routes, failed promotion and replacement of the current release. Open http://127.0.0.1:4173/ to inspect the preview.

## Dedicated staging account

Use a staging host only. Install activate.sh, verify.mjs and serve.mjs from this directory in ~/creator-ai-preview for the deployment user. Run Node 20 as that unprivileged user under the host's supervisor, with the following command.

```sh
node "$HOME/creator-ai-preview/serve.mjs" "$HOME/creator-ai-preview/current"
```

Expose only through an approved TLS reverse proxy for the staging origin. Keep the staging origin separate from the production origin. Provision the GitHub staging environment with STAGING_USER and STAGING_HOST variables, an environment-scoped STAGING_PRIVATE_KEY and a STAGING_KNOWN_HOSTS entry verified independently. No secrets belong in this repository.

Run CI manually on main to deploy. Pull requests and pushes run checks without installing anything on the host. The last verified dist directory stays active if verification fails. To roll back while deployments are stopped, point a temporary symlink at the desired earlier verified releases/<id>/dist and use mv -Tf to rename it to current. Refresh the browser and verify the login form is disabled.
