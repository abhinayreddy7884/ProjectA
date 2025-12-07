# Student Chat Feature - Setup Guide

## 🎓 Students-Only Chat Room

This feature adds a verified students-only chat room where college students can verify their identity using .edu email addresses and chat with other verified students.

---

## ✅ **What Was Added**

### Backend
1. **Database Migration:** `backend/migrations/add_student_verification.sql`
   - `student_verifications` table
   - `student_chat_messages` table
   - Updated `users` table with student verification columns

2. **New Route:** `backend/routes/studentRoutes.js`
   - POST `/api/student/verify-request` - Request verification code
   - POST `/api/student/verify-confirm` - Confirm verification code
   - GET `/api/student/status` - Check verification status
   - GET `/api/student/chat/messages` - Get chat messages (verified students only)
   - POST `/api/student/chat/message` - Send chat message (verified students only)
   - GET `/api/student/stats` - Get student chat statistics

3. **Socket.IO Events:** Updated `backend/server.js`
   - `join_student_chat` - User joins student chat room
   - `leave_student_chat` - User leaves student chat room
   - `new_student_message` - Broadcast new messages to all students

### Frontend
1. **New Component:** `frontend/src/components/StudentChat.jsx`
   - Student verification UI
   - Real-time chat interface
   - College statistics display

2. **Updated App:** `frontend/src/App.jsx`
   - Added "Student Chat" menu item
   - Added `/student-chat` route

---

## 🚀 **Setup Instructions**

### 1. Run Database Migration

```bash
# From backend directory
cd backend

# Run the migration
psql -d your_database_name -f migrations/add_student_verification.sql

# Or if using docker-compose:
docker exec -i your_postgres_container psql -U your_user -d dating_app < migrations/add_student_verification.sql
```

### 2. Restart Backend Server

```bash
# Make sure server picks up the new routes
cd backend
npm start
```

### 3. Test the Feature

1. Login to the app
2. Click "Student Chat" in the menu
3. Enter a .edu email address
4. Check console for verification code (email sending not implemented yet)
5. Enter the 6-digit code
6. Access the chat room!

---

## 📧 **Email Sending (TODO)**

Currently, verification codes are logged to console. To enable actual email sending:

### Option 1: SendGrid (Recommended)

```bash
npm install @sendgrid/mail
```

Update `backend/routes/studentRoutes.js`:

```javascript
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

async function sendVerificationEmail(email, code) {
    const msg = {
        to: email,
        from: 'verify@yourapp.com', // Use your verified sender
        subject: 'Verify Your Student Email',
        text: `Your verification code is: ${code}`,
        html: `
            <h2>Verify Your Student Email</h2>
            <p>Your verification code is: <strong style="font-size:24px; letter-spacing:4px;">${code}</strong></p>
            <p>This code expires in 15 minutes.</p>
        `,
    };
    
    await sgMail.send(msg);
}
```

Add to `.env`:
```
SENDGRID_API_KEY=your_sendgrid_api_key
```

### Option 2: Nodemailer (Free Alternative)

```bash
npm install nodemailer
```

```javascript
const nodemailer = require('nodemailer');

async function sendVerificationEmail(email, code) {
    const transporter = nodemailer.createTransporter({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Verify Your Student Email',
        html: `
            <h2>Verify Your Student Email</h2>
            <p>Your verification code is: <strong>${code}</strong></p>
            <p>This code expires in 15 minutes.</p>
        `
    });
}
```

---

## 🔒 **Security Features**

1. **Email Validation:** Only .edu emails accepted
2. **Code Expiration:** Codes expire after 15 minutes
3. **One Email Per User:** Can't verify same email twice
4. **Authentication Required:** Must be logged in
5. **Verification Required:** Must be verified to access chat
6. **Message Length Limits:** Max 1000 characters per message

---

## 💬 **How It Works**

### Verification Flow:
```
1. User enters .edu email
   ↓
2. System generates 6-digit code
   ↓
3. Code sent to email (expires in 15 min)
   ↓
4. User enters code
   ↓
5. System verifies code
   ↓
6. User marked as verified student
   ↓
7. Access granted to student chat room
```

### Chat Flow:
```
1. Verified student opens chat
   ↓
2. Socket.IO connection established
   ↓
3. User joins 'student_chat_room'
   ↓
4. Recent messages loaded
   ↓
5. User sends message
   ↓
6. Message saved to database
   ↓
7. Broadcast to all students in room
   ↓
8. All clients receive message instantly
```

---

## 📊 **Database Tables**

### student_verifications
```sql
- id (SERIAL)
- user_id (FK to users)
- student_email (VARCHAR)
- verification_code (6 digits)
- verified (BOOLEAN)
- expires_at (TIMESTAMP)
- verified_at (TIMESTAMP)
- created_at (TIMESTAMP)
```

### student_chat_messages
```sql
- id (SERIAL)
- user_id (FK to users)
- user_name (VARCHAR)
- message (TEXT)
- created_at (TIMESTAMP)
```

### users (new columns)
```sql
- is_student_verified (BOOLEAN)
- student_email (VARCHAR)
- college_name (VARCHAR)
```

---

## 🎯 **Features**

✅ .edu email verification  
✅ 6-digit verification codes  
✅ Real-time chat with Socket.IO  
✅ College name extraction from email  
✅ Student statistics display  
✅ Top colleges leaderboard  
✅ Message history (last 50 messages)  
✅ Verified students only access  
✅ Responsive UI  
✅ Auto-scroll to latest messages  

---

## 🔄 **Future Enhancements**

- [ ] Manual ID verification (for non-.edu emails)
- [ ] Photo sharing in chat
- [ ] Private student-to-student messaging
- [ ] College-specific sub-rooms
- [ ] Message reactions (emojis)
- [ ] Message editing/deletion
- [ ] User online status indicators
- [ ] Typing indicators in group chat
- [ ] Push notifications for new messages
- [ ] Message search
- [ ] User mentions (@username)
- [ ] Report/flag inappropriate messages
- [ ] Admin moderation tools

---

## 🐛 **Troubleshooting**

### "Must be a .edu email address"
- Make sure email ends with `.edu`
- Check for typos
- Some international universities might not use .edu

### "This email is already verified by another user"
- Each .edu email can only be used once
- Use a different student email

### "Verification code expired"
- Codes expire after 15 minutes
- Request a new code

### Chat not loading
- Check if you're verified (look for green checkmark)
- Check browser console for errors
- Make sure Socket.IO is connected
- Verify backend is running on port 5000

### Messages not appearing
- Check Socket.IO connection
- Verify you're in the student_chat_room
- Check backend logs for errors

---

## 📝 **API Examples**

### Request Verification
```bash
curl -X POST http://localhost:5000/api/student/verify-request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"email": "student@stanford.edu"}'
```

### Confirm Verification
```bash
curl -X POST http://localhost:5000/api/student/verify-confirm \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"code": "123456"}'
```

### Send Message
```bash
curl -X POST http://localhost:5000/api/student/chat/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"message": "Hello everyone!"}'
```

### Get Messages
```bash
curl -X GET "http://localhost:5000/api/student/chat/messages?limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## ✅ **Testing Checklist**

- [ ] Can request verification with .edu email
- [ ] Cannot request with non-.edu email
- [ ] Verification code logged to console
- [ ] Can confirm code and get verified
- [ ] Invalid code shows error
- [ ] Expired code shows error
- [ ] Verified badge appears
- [ ] Can access student chat room
- [ ] Non-verified users blocked from chat
- [ ] Can send messages
- [ ] Messages appear in real-time
- [ ] College name displayed correctly
- [ ] Student stats show correct numbers
- [ ] Can see other students' messages
- [ ] Messages persist on page reload

---

**Feature is ready to use! Just add email sending for production.** 🎉
