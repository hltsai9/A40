# A40 K8s Lab — Documentation

A static documentation website for building a Kubernetes lab on **3× HPE
ProLiant DL380 Gen10 Plus** servers, each with **2× NVIDIA A40** GPUs,
virtualized with **KubeVirt**.

## Contents

| File | Chapter |
|------|---------|
| `index.html` | 0 · Overview |
| `a40.html` | 1 · The NVIDIA A40 GPU |
| `architecture.html` | 2 · Cluster Architecture |
| `ha.html` | 3 · High Availability |
| `gpu-usage.html` | 4 · Using GPU Resources |
| `assets/style.css` | Shared dark-theme stylesheet |

## View locally

The site is plain HTML — no build step. Open `index.html` directly in a
browser, or serve the folder over HTTP:

```bash
# Python 3
python3 -m http.server 8080

# or Node
npx serve .
```

Then visit <http://localhost:8080>.

## Deploy

Drop the folder onto any static host: GitHub Pages, Cloudflare Pages,
Netlify, S3 + CloudFront, an nginx pod inside the very cluster it
documents, etc.

```bash
# Example: serve from an nginx pod in the lab
kubectl create configmap a40-docs --from-file=./
kubectl run a40-docs --image=nginx:alpine --port=80 \
  --overrides='{"spec":{"containers":[{"name":"a40-docs","image":"nginx:alpine","volumeMounts":[{"name":"site","mountPath":"/usr/share/nginx/html"}]}],"volumes":[{"name":"site","configMap":{"name":"a40-docs"}}]}}'
```
