import json
import boto3
import uuid

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table('EventRegistrations')

sqs = boto3.client('sqs')

QUEUE_URL = 'https://sqs.ap-south-1.amazonaws.com/958175315514/event-queue'

def lambda_handler(event, context):
    body = json.loads(event['body'])

    team_id = str(uuid.uuid4())

    item = {
        'team_id': team_id,
        'team_name': body['team_name'],
        'members': body['members'],
        'email': body['email'],
        'phone': body['phone'],
        'event': body['event'],
        'slot': "10:00 AM - 10:15 AM"
    }

    # Save in DynamoDB
    table.put_item(Item=item)

    # Send to SQS
    sqs.send_message(
        QueueUrl=QUEUE_URL,
        MessageBody=json.dumps(item)
    )

    return {
        "statusCode": 200,
        "headers": {
            "Access-Control-Allow-Origin": "*"
        },
        "body": json.dumps({
            "message": "Registered! Ticket will be sent to your email."
        })
    }