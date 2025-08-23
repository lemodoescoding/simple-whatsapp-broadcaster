### Whatsapp Automation Send Message Microservice

##### Prerequisites:

Node.js installed (> v18)

##### Usage and Guide

1. Clone to your local machine by git

```bash
git clone https://github.com/lemodoescoding/simple-whatsapp-broadcaster/
```

2. Install all dependencies

```bash
cd simple-whatsapp-broadcaster
npm install
```

3. Run the microservice

```bash
# for dev mode
npm run dev

# for normal mode
npm run start

```

4. You will see a QR-Code displayed on your terminal, open up your Mobile App Whatsapp and go to the Linked Devices, and
   scan the QR-code.

5. If everything goes well, the console log will shows 'Whatsapp client is ready' and there will be a new session
   that belongs to the microservice (on my system it is indicated by an session of Google Chrome on Mac OS).

##### Send message

1. Open your browser
2. Open the webpage using localhost, the default port is 3000, you can customize the port by defining on the `.env` file
3. A webpage with `Send Message` box will appear, this page is for sending a single message to a single number,
4. If you want to bulk send (single message, many number will receive), there is a link at bottom 'Send Bulk Message'
5. Type out your message and also give the Phone Number, after you had done fill the inputs given, hit the `POST Message` button to send the message
6. For bulk send you need a CSV file and inside there must be a column (separated by comma by default) that has the phone numbers you want to bulk send
7. Provide the column name for the phone numbers, the message will automatically send by the system every 3 seconds.
8. If you want to close the microservice, just hit Ctrl+C on the terminal where the process is running, it will logout your Whatsapp session used to send message by this microservice
9. If you want to make sure the linked device used by this microservice has fully destroyed or logged-out, head over to your phone and manually log out the session (usually it is indicated by the Chrome device and labeled 'Mac OS')

by lemodoescoding
