# Dating App - User Guide

> **Simple guide to understand what this dating app does**  
> Last Updated: December 1, 2025

---

## 🎯 What Is This App?

A dating platform where people can:
- **Find matches** based on age and gender preferences
- **Chat in real-time** with instant messaging
- **Make friends** by sending friend requests
- **Stay safe** with blocking and reporting features
- **Browse anonymously** as a guest without creating an account

---

## 📱 Main Features

### 1. **Create an Account (or Browse as Guest)**

**Regular Account:**
- Sign up with email and password
- Create your profile (name, age, gender, bio, location, interests)
- Your profile is saved permanently
- Full access to all features

**Guest Mode:**
- No sign-up needed
- Browse anonymously with a random name like "Stranger ABC1234"
- Can message and view profiles
- Session lasts 1 hour
- **Limitations:** Can't add friends or update profile

---

### 2. **Discover People**

**What You Can Do:**
- See all active users (people who were online in the last 5 minutes)
- Filter by **gender** (Male, Female, Non-binary, or All)
- Filter by **age range** (use slider or quick presets like 18-25, 26-35)
- Switch between **Card View** (like Tinder) or **List View** (like a file browser)
- See visual indicators:
  - ❤️ Pink glow = popular user (many likes)
  - 🚩 Red overlay = reported user (potential scammer)

**Actions on Each Profile:**
- 💬 **Message** - Start a conversation
- 🤝 **Friend Request** - Send a friend request
- ❤️ **Like** - Show interest (they'll see a like counter)
- 🚩 **Flag** - Report if suspicious/inappropriate

**Auto-Refresh:**
- Discovery page refreshes every 60 seconds automatically (only if you're active)

---

### 3. **How Visibility Works**

**5-Minute Online Window:**
- You're visible to others only if you've been active in the last 5 minutes
- The app sends a "heartbeat" every 60 seconds to keep you visible
- If you don't move your mouse/type for 2+ minutes, heartbeat stops
- After 5 minutes of no heartbeat, you disappear from others' discovery pages

**15-Minute Auto-Logout:**
- If you don't interact with the app for 15 minutes (no clicks, typing, scrolling), you're automatically logged out
- Your time spent is saved
- You become invisible to everyone immediately

**Bottom Line:**
- Stay active = stay visible
- Go idle = disappear after 5 minutes
- Completely inactive = logged out after 15 minutes

---

### 4. **Friends System**

**Send Friend Requests:**
- Click 🤝 on someone's profile
- Add an optional message
- They'll see it in their "Received Requests" tab

**Manage Requests:**
- **Inbox (📥):** Accept or reject requests from others
- **Sent (📤):** See pending requests you sent, cancel if needed
- **Friends (👥):** See all your accepted friends

**Friend Actions:**
- 💬 Message them directly
- Remove friend (with confirmation)

**Guest Restrictions:**
- Guests see a "Members Only" banner on the Friends tab
- Prompts to sign up for a free account

---

### 5. **Real-Time Messaging**

**How It Works:**
- Click 💬 on any profile to start a conversation
- Messages are instant (powered by Socket.IO)
- See when someone is typing ("typing..." indicator)
- Get read receipts (✓✓ double checkmark when they read your message)
- Unread message counts show on conversations

**Inbox Features:**
- **Left Sidebar:** List of all your conversations
  - Profile pictures
  - Last message preview
  - Red badge for unread messages
  - Timestamps (e.g., "Just now", "5m ago")

- **Chat Window:**
  - Your messages = blue bubbles on the right
  - Their messages = white bubbles on the left
  - Auto-scrolls to latest message
  - Shows timestamps on all messages

**Privacy:**
- Messages are stored in the database
- **Auto-deletion:** When both users are logged out for 24+ hours, their messages are deleted automatically (saves storage costs)

---

### 6. **Safety Features**

**Block Users:**
- Click 🚩 Flag button on someone's profile
- Confirm to block them
- They become invisible to you
- They can't message or see your profile

**Report Users:**
- Report fake profiles, harassment, or inappropriate content
- Categories: harassment, fake profile, inappropriate content
- After **3 reports**, user is automatically flagged (visible to others)
- After **5 reports**, user is banned for 1 day

**Emergency Contacts:**
- Add trusted contacts (name, phone, email)
- Set up safety check-ins before dates
- Mark location and time for your date
- Update status: completed, cancelled, or **emergency** (triggers notification)

**Safety Tips:**
- First Date: Meet in public, tell a friend
- Online Safety: Don't share personal info too quickly
- During Date: Stay in control, have an exit plan
- After Date: Let someone know you're home safe

**Safety Resources:**
- Links to domestic violence hotline
- Sexual assault support (RAINN)
- Crisis text line
- Suicide prevention lifeline

---

### 7. **Like System**

**How It Works:**
- Click ❤️ on someone's profile
- They see a like counter increase
- Popular users get a pink glow overlay (more likes = stronger glow)
- You can see who's liked based on the ❤️ badge

**Visual Feedback:**
- 1 like = 10% pink overlay
- 5 likes = 50% pink overlay (max)
- Helps identify popular/attractive profiles

---

### 8. **Flag/Report System**

**Flagging Users:**
- Click 🚩 on suspicious profiles
- Add reason (spam, scam, fake profile)
- User's flag count increases
- You automatically block them

**What Happens:**
- **3 flags:** User is marked as "FLAGGED" (visible to others)
- **5 flags:** User is **banned for 1 day**
- Red overlay appears on their profile (20% per flag, max 100%)
- Helps community identify scammers

---

### 9. **Session Tracking**

**Your Profile Shows:**
- **Total Time:** All time spent on the app across all logins
- **Current Session:** How long you've been online this session
- **Total + Current:** Combined time

**Why It Matters:**
- Shows how active a user is
- Long sessions = more engaged users

---

### 10. **Guest Mode Details**

**What Guests Can Do:**
- ✅ Browse discovery page
- ✅ View profiles
- ✅ Send/receive messages
- ✅ Like users
- ✅ Flag users

**What Guests Can't Do:**
- ❌ Update profile
- ❌ Send/receive friend requests
- ❌ Access Friends tab

**Time Limits:**
- Session expires after 1 hour
- Account deleted after 24 hours of inactivity
- Can always create a free account to keep data

---

## 🔄 How the App Stays Efficient

**Automated Cleanup (Every 24 Hours):**
1. **Deletes old messages** from logged-out users (saves storage)
2. **Removes empty conversations** (no messages)
3. **Deletes typing indicators** older than 5 minutes
4. **Removes old guest accounts** (24+ hours old)
5. **Cleans up old site visit data** (keeps 30 days)

**Why?**
- Reduces database costs
- Keeps the app fast
- Focuses on active users

---

## 🎨 User Interface

### Discovery Page

**Top Section:**
- Refresh button
- View mode toggle (Card/List)

**Filters:**
- Gender tabs (All, Male, Female, Non-binary) with counts
- Age range slider with quick presets
- Reset filters button

**Main Section:**
- **Discover Tab:** Browse all active users
- **Friends Tab:** Manage friend requests and friends list
- **Inbox Tab:** Real-time messaging

---

### Profile Card (Grid View)

- Profile picture (or default avatar based on gender)
- Name, Age, Gender icon
- Location
- Bio (truncated to 2 lines)
- Interests (max 3 shown, "+2 more" if extras)
- Like count badge (if they have likes)
- Flag badge (if they're reported)
- Action buttons: Message, Friend Request, Like, Flag

---

### List View

- Compact file-system style rows
- Profile pic thumbnail
- Name, age, location in one line
- Bio preview (truncated)
- Same action buttons on the right

---

## 🚀 What's Coming Next

**Production Launch (1-2 weeks):**
- Deploy to cloud hosting (AWS/DigitalOcean)
- Get a domain name and HTTPS security
- Add email verification
- Image uploads (currently just URLs)
- Password reset functionality
- Privacy policy and terms of service

**Future Features:**
- Emoji picker in messages
- Photo/video sharing
- Voice/video calls
- Group chats
- Advanced matching algorithm
- Premium subscriptions

---

## 💡 Quick Tips

1. **Stay active** to remain visible (move mouse, click, type)
2. **Like users** to show interest without messaging
3. **Use filters** to find exactly who you're looking for
4. **Report suspicious users** to keep the community safe
5. **Add emergency contacts** before meeting someone
6. **Check safety tips** before your first date
7. **Guests:** Sign up for free to keep your conversations and make friends

---

## 🆘 Troubleshooting

**Can't see any users?**
- Make sure you're online
- Check if anyone is active (5-minute window)
- Try refreshing the page

**Messages not sending?**
- Check your internet connection
- Refresh the page
- Make sure the other person hasn't blocked you

**Got logged out?**
- You were inactive for 15 minutes
- Just log back in

**Profile not updating?**
- Guest accounts can't update profiles
- Create a free account for full features

---

## 📞 Support

If you encounter issues or have questions:
- Check the browser console for errors
- Refresh the page
- Clear cache and cookies
- Try a different browser

---

**Happy Dating! 💖**

Find your match, stay safe, and have fun connecting with others!
