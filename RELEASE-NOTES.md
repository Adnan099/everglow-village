# Everglow Village — Current Release Notes

This repository contains the current project bundle, including the walkable Christmas village, visitor sharing, guestbook/dashboard features, snowman systems, Evergreen Studio, mini-games, themes, and local Christmas music.

## Current project contents

- Browser-based village exploration with keyboard and touch controls.
- Village creation and visitor invite links.
- Sealed Great Tree messages.
- Collectible stars and Gift Match.
- Characters and local snowball-fight gameplay.
- Shared snowmen and owner moderation.
- Evergreen Studio customization.
- Christmas music, themes, and night mode.
- Supabase-backed shared features when configured.

## Database migrations

The SQL files with version numbers are intentionally retained as migration history. Apply them according to [DEPLOYMENT.md](DEPLOYMENT.md), and do not blindly rerun older migrations against an already-upgraded live database.

## Verification status

The repository contents and documentation have been reviewed for this cleanup. This does not certify live Netlify deployment, Supabase RPC behavior, cross-device synchronization, or physical-device testing. Those require testing against the actual deployed site and configured Supabase project.
