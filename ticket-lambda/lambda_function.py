import json
import boto3
import qrcode
from io import BytesIO

# AWS clients
s3 = boto3.client('s3')
sns = boto3.client('sns')

# 🔴 UPDATE THESE
BUCKET = 'event-ticket-vaishnavi'
TOPIC_ARN = 'arn:aws:sns:ap-south-1:958175315514:event-notification'

def lambda_handler(event, context):
    print("EVENT RECEIVED:", event)

    for record in event['Records']:
        try:
            body = json.loads(record['body'])
            print("BODY:", body)

            team_id = body['team_id']

            # 🎯 QR DATA
            qr_data = f"""
Team: {body['team_name']}
Event: {body['event']}
Slot: {body['slot']}
Team ID: {team_id}
"""

            # 🔥 GENERATE QR
            qr = qrcode.make(qr_data)

            buffer = BytesIO()
            qr.save(buffer, format="PNG")

            key = f"tickets/{team_id}.png"

            # 📦 UPLOAD TO S3
            s3.put_object(
                Bucket=BUCKET,
                Key=key,
                Body=buffer.getvalue(),
                ContentType='image/png'
            )

            print("Uploaded to S3")

            ticket_url = f"https://{BUCKET}.s3.amazonaws.com/{key}"

            # 📩 SEND EMAIL
            message = f"""
🎟️ EPOQUE EVENT TICKET 🎟️

Team: {body['team_name']}
Event: {body['event']}
Slot: {body['slot']}

Download your ticket:
{ticket_url}
"""

            sns.publish(
                TopicArn=TOPIC_ARN,
                Message=message,
                Subject="Your EPOQUE Ticket"
            )

            print("Email sent successfully")

        except Exception as e:
            print("ERROR:", str(e))