# Appalachian Moon Website

Static, modern site scaffold for the band. Everything is plain HTML/CSS/JS so you can drop it onto IONOS or any static host.

## Structure
- `index.html` – homepage sections: hero, music, gallery, video, tour, contact.
- `assets/css/main.css` – styling and theme tokens.
- `assets/js/main.js` – navigation toggle, contact form handling, and dynamic media rendering.
- `assets/data/gallery.json` – photo data.
- `assets/data/videos.json` – video data.
- `media/` – drop all photos, logos, and videos here. Paths in the data files point into this folder.

## Adding photos
1) Place images into `media/` (JPG/PNG/WebP recommended).
2) Add entries to `assets/data/gallery.json`:
```json
[
  {
    "src": "media/live-room-01.jpg",
    "title": "Live Room",
    "caption": "Captured at Blue Ridge Auditorium",
    "alt": "Appalachian Moon performing under blue lights"
  }
]
```
Refresh the page to see them in the gallery.

## Adding videos
1) Put thumbnails into `media/` or link a hosted image.
2) Add entries to `assets/data/videos.json`:
```json
[
  {
    "title": "Midnight Drive (Live)",
    "description": "Shot at The Crown, Asheville",
    "thumb": "media/midnight-drive-thumb.jpg",
    "url": "https://youtu.be/your-video"
  }
]
```

## Contact form
- Update the `action` attribute in the form inside `index.html` with your Formspree (or similar) endpoint. The JS posts the form and shows status messages.

## Admin dashboard (edit copy, gallery, videos)
- Start the lightweight server: `npm install` then `npm run start` (or `node server.js`).
- Open `http://localhost:3000/admin` to access the dashboard.
- Update hero/section copy, tour dates, socials, gallery items, and video entries. Use paths like `media/your-photo.jpg` for assets already placed in `media/`.
- Saving writes to `assets/data/content.json`, `assets/data/gallery.json`, and `assets/data/videos.json`. The public site reads these files directly.

### Deploying admin to IONOS
- Upload the entire project (including `admin/`, `server.js`, and `assets/data/*`).
- Run `npm install` on the server, then `npm run start` (or configure a process manager) to serve both the site and the admin at `:3000` (or your chosen port). Point your domain to that port or use a reverse proxy.
- If you only need static hosting, you can skip the admin backend and edit the JSON files manually.

## Deploying to IONOS (simple static hosting)
1) Build step is not required. Just upload the project files to your web root via SFTP or the IONOS file manager.
2) Keep the folder structure intact so `assets/` and `media/` stay alongside `index.html`.
3) If using HTTPS-only forms, ensure the domain has TLS enabled.

## Notes
- The navigation collapses on small screens; the hero and panels remain accessible without JS.
- All styling uses CSS variables for quick theme tweaks; adjust the `:root` block in `main.css`.
- The gallery and video sections show an empty-state message until data is added.
