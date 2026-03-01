import requests
import smtplib
from email.mime.text import MIMEText

TELEGRAM_BOT_TOKEN = "YOUR_TELEGRAM_BOT_TOKEN"
TELEGRAM_CHAT_ID = "YOUR_TELEGRAM_CHAT_ID"

SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_USER = "your_email@gmail.com"
SMTP_PASS = "your_app_password"
EMAIL_TO = "alert_recipient@gmail.com"

def send_telegram_alert(message):
    """
    Sends a message to a Telegram group via Bot API.
    """
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = {
        "chat_id": TELEGRAM_CHAT_ID,
        "text": message
    }
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        print("Telegram alert sent successfully.")
    except Exception as e:
        print(f"Failed to send Telegram alert: {e}")

def send_email_alert(subject, message):
    """
    Sends an email alert using Gmail SMTP.
    """
    msg = MIMEText(message)
    msg['Subject'] = subject
    msg['From'] = SMTP_USER
    msg['To'] = EMAIL_TO

    try:
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASS)
        server.sendmail(SMTP_USER, EMAIL_TO, msg.as_string())
        server.quit()
        print("Email alert sent successfully.")
    except Exception as e:
        print(f"Failed to send Email alert: {e}")

def check_and_alert(ip, status, temperature, temp_threshold=85):
    """
    Checks miner status and temperature, triggers alerts if necessary.
    """
    if status == 'offline':
        msg = f"⚠️ ALERT: Miner {ip} is OFFLINE!"
        send_telegram_alert(msg)
        send_email_alert(f"Miner Offline: {ip}", msg)
    elif temperature > temp_threshold:
        msg = f"🔥 ALERT: Miner {ip} temperature is too high! ({temperature}°C > {temp_threshold}°C)"
        send_telegram_alert(msg)
        send_email_alert(f"Miner Overheating: {ip}", msg)

if __name__ == "__main__":
    check_and_alert("192.168.1.100", "online", 90)
