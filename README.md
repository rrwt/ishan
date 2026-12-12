# Ishan's Birthday Invitations

The GitHub Pages site redirects its base URL to the third birthday invitation at `./3rd/`. The second birthday invitation remains available at `./2nd/`.

## Preview

From the repository root, run:

```bash
python3 -m http.server 3000
```

Open [the site root](http://localhost:3000/) to follow the redirect to the current invitation. It uses plain HTML, CSS, and JavaScript, with no build or install step.

## Launch the third birthday

1. Update the date and local time on the invitation in the RSVP section of `3rd/index.html` after confirming the schedule. In the map section, check the directions button on a phone.
2. Create a Formspree form and verify the email recipient or enable the WhatsApp notification and verify the phone number. The public form endpoint is safe to use as the form action. Leave recipient details in the Formspree dashboard.
3. In the same RSVP section, set the form's `action` to the Formspree endpoint, remove `disabled` from the submit button, and clear the text inside `rsvp-status`. Send a test RSVP and check that the recipient receives both the name and headcount.
4. If the site uses a different domain, update the absolute `og:image` URL in both `index.html` and `3rd/index.html`.
5. Publish the repository root through the existing GitHub Pages setup. Open the deployed link on a phone and confirm navigation, directions, and form delivery.
