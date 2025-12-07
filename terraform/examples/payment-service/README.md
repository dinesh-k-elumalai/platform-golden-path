# Example Node.js Service

This is an example microservice that uses the Golden Path deployment workflow.

## Quick Start

1. Clone this repository
2. Update the service configuration in `.github/workflows/deploy.yml`
3. Push to main branch - automatic deployment will trigger

## Project Structure

```
payment-service/
├── src/
│   ├── index.js          # Application entry point
│   ├── routes/           # API routes
│   ├── middleware/       # Express middleware
│   └── utils/            # Utility functions
├── tests/
│   └── integration.test.js
├── Dockerfile
├── package.json
└── .github/
    └── workflows/
        └── deploy.yml    # Golden Path deployment
```

## Local Development

```bash
npm install
npm run dev
```

## Testing

```bash
npm test
```

## Deployment

Deployment is fully automated via the Golden Path:

1. Push to `main` branch
2. GitHub Actions triggers automatically
3. Code is built and scanned for security issues
4. Tests run in container
5. Infrastructure is provisioned via Terraform
6. Service deploys to ECS
7. Smoke tests verify deployment
8. Slack notification sent

Total deployment time: **12-15 minutes**

## Monitoring

After deployment, you'll automatically get:

- CloudWatch Dashboard: See the CloudWatch console
- Log Aggregation: All logs in CloudWatch Logs
- Alarms: Automatically configured for CPU, memory, and errors
- Distributed Tracing: X-Ray integration enabled

## Configuration

### Environment Variables

Set these in GitHub Secrets:
- `AWS_DEPLOYMENT_ROLE`: ARN of the deployment role
- `SLACK_WEBHOOK`: (Optional) Slack webhook for notifications

### Service Configuration

Edit `.github/workflows/deploy.yml`:

```yaml
with:
  service_name: payment-service  # Your service name
  environment: prod              # dev/staging/prod
  runtime: nodejs                # nodejs/python/go/java
  team: payments                 # Team owner
```

## Health Check

The service must implement a `/health` endpoint:

```javascript
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});
```

## Rollback

If deployment fails, automatic rollback occurs:
- Previous task definition is restored
- Service returns to last known good state
- Slack notification sent with failure details

## Custom Configuration

Need custom infrastructure settings? Override in the workflow:

```yaml
# In deploy.yml
environment_config = {
  prod = {
    min_capacity = 4        # Custom scaling
    max_capacity = 20
    cpu          = "1024"   # More CPU
    memory       = "2048"   # More memory
  }
}
```

## Support

Questions? Check the [Platform Engineering Wiki](https://wiki.example.com) or ping #platform-engineering on Slack.
