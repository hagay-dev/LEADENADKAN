# NadlanNation | Lead Management 2026

מערכת לניהול הלידים מכנסי NadlanNation, עם מסד נתונים משותף לכל הצוות.

## מה יש בפרויקט
- `public/index.html`: הממשק.
- `api/`: השרת ששומר את הנתונים ומשתף אותם בין כל מי שנכנס.
- `api/_seed.json`: 31 הלידים הקיימים. הם נטענים למסד הנתונים פעם אחת, בהפעלה הראשונה.

## לאחר ההעלאה ל־Vercel
1. **Storage** ← **Create Database** ← **Upstash for Redis** ← **Free** ← **Connect** לפרויקט.
2. (רשות) **Settings** ← **Environment Variables** ← `TEAM_PASSWORD` = סיסמת צוות.
3. **Deployments** ← ⋯ ← **Redeploy**.
4. בדיקה: `https://<הכתובת שלכם>/api/health` צריך להציג `database: connected`.

עד שהשלב הראשון מושלם, האתר מציג את הלידים, אבל שינויים נשמרים רק בדפדפן שבו עבדו.
