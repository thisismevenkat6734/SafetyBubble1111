# Safety Bubble

Guest-first personal safety companion. No login or registration is required to open and use the available tools.

## Current web build
- Guest-first home screen
- Trusted contacts stored locally in the current browser
- Emergency dialler link and a user-prepared SOS message
- User-initiated location retrieval and explicit share action
- Local safe-journey status and safety checklist
- Privacy controls: export and clear local data
- PWA manifest and offline app shell

## Run
Serve this project over HTTPS or localhost for location access and service-worker installation. GitHub Pages is a suitable static host.

## Safety limitations
This browser-based companion is not an emergency dispatch service. It cannot silently send SMS, automatically place calls in the background, monitor location when closed, guarantee message delivery, perform AI threat detection, or dispatch emergency services. Calls and sharing require user action and depend on device/network support. Location requires browser permission.

Contacts, journey status and checklist items are stored in localStorage on this device. Anyone with access to the browser profile may view them. This static build has no backend, OTP, verified volunteer network or cloud sync.

For immediate danger, contact the official emergency service in your location. Do not rely on this website as your only safety plan.
