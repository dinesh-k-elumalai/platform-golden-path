# Getting Started with Golden Path

This guide will walk you through deploying your first service using the Golden Path in under 30 minutes.

## Prerequisites

Before you begin, ensure you have:

1. **AWS Account** with the following resources:
   - VPC with public and private subnets
   - ECS Cluster named `platform-services`
   - S3 bucket for Terraform state: `platform-terraform-state`
   - IAM role for GitHub Actions with appropriate permissions

2. **GitHub Account** with:
   - Repository for your service
   - Permissions to add secrets
   - GitHub Actions enabled

3. **Local Development Environment**:
   - Docker installed
   - AWS CLI configured
   - Terraform 1.6+ installed
   - Git installed

## Step 1: Set Up AWS Infrastructure

### Create the ECS Cluster

```bash
aws ecs create-cluster --cluster-name platform-services
```

### Create VPC (if you don't have one)

```bash
# Use the AWS VPC wizard or create manually
# Ensure you tag subnets:
# - Public subnets: Tag "Tier" = "public"
# - Private subnets: Tag "Tier" = "private"
# - VPC: Tag "Name" = "platform-vpc"
```

### Create Terraform State Bucket

```bash
aws s3api create-bucket \
  --bucket platform-terraform-state \
  --region us-east-1

aws s3api put-bucket-versioning \
  --bucket platform-terraform-state \
  --versioning-configuration Status=Enabled

aws s3api put-bucket-encryption \
  --bucket platform-terraform-state \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }'
```

### Create GitHub Actions IAM Role

```bash
# Create trust policy
cat > github-trust-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::YOUR_ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": "repo:YOUR_ORG/YOUR_REPO:*"
        }
      }
    }
  ]
}
EOF

# Create the role
aws iam create-role \
  --role-name GithubActionsDeploymentRole \
  --assume-role-policy-document file://github-trust-policy.json

# Attach necessary policies
aws iam attach-role-policy \
  --role-name GithubActionsDeploymentRole \
  --policy-arn arn:aws:iam::aws:policy/PowerUserAccess
```

## Step 2: Clone and Customize

### Clone the Golden Path Repository

```bash
git clone https://github.com/dinesh-k-elumalai/platform-golden-path.git
cd platform-golden-path
```

### Create Your Service

```bash
# Copy the example service
cp -r terraform/examples/payment-service ../my-awesome-service
cd ../my-awesome-service

# Initialize git
git init
git add .
git commit -m "Initial commit"

# Add remote
git remote add origin https://github.com/dinesh-k-elumalai/my-awesome-service.git
git push -u origin main
```

## Step 3: Configure Your Service

### Update Application Code

Edit `src/index.js` with your application logic:

```javascript
// Keep the /health endpoint - it's required!
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Add your routes
app.get('/api/v1/my-endpoint', async (req, res) => {
  // Your logic here
});
```

### Update Dockerfile (if needed)

The provided Dockerfile works for most Node.js apps. If you need to customize:

```dockerfile
FROM node:18-alpine AS builder

# Add any build dependencies
RUN apk add --no-cache python3 make g++

# ... rest of Dockerfile
```

### Configure GitHub Workflow

Edit `.github/workflows/deploy.yml`:

```yaml
name: Deploy My Service

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    uses: dinesh-k-elumalai/platform-golden-path/.github/workflows/golden-path-deploy.yml@main
    with:
      service_name: my-awesome-service  # Change this
      environment: prod
      runtime: nodejs
      team: backend                      # Change this
    secrets:
      AWS_DEPLOYMENT_ROLE: ${{ secrets.AWS_DEPLOYMENT_ROLE }}
      SLACK_WEBHOOK: ${{ secrets.SLACK_WEBHOOK }}
```

## Step 4: Add GitHub Secrets

In your GitHub repository:

1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Add:
   - Name: `AWS_DEPLOYMENT_ROLE`
   - Value: `arn:aws:iam::YOUR_ACCOUNT_ID:role/GithubActionsDeploymentRole`

4. (Optional) Add Slack webhook:
   - Name: `SLACK_WEBHOOK`
   - Value: Your Slack webhook URL

## Step 5: Deploy!

### Push to GitHub

```bash
git add .
git commit -m "Configure for my-awesome-service"
git push origin main
```

### Watch the Deployment

1. Go to your repository on GitHub
2. Click **Actions** tab
3. Watch the workflow run

You'll see these steps:
- ✅ Validate and Security Scan (2 min)
- ✅ Run Tests (1 min)
- ✅ Push Image (1 min)
- ✅ Deploy Infrastructure (3 min)
- ✅ Deploy Service (4 min)
- ✅ Smoke Tests (1 min)

Total time: ~12 minutes

## Step 6: Verify Deployment

### Check Service Health

```bash
# Get the service URL from GitHub Actions output or:
SERVICE_URL=$(aws elbv2 describe-load-balancers \
  --names my-awesome-service-alb \
  --query 'LoadBalancers[0].DNSName' \
  --output text)

curl http://$SERVICE_URL/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-12-05T10:30:00.000Z",
  "service": "my-awesome-service",
  "environment": "prod"
}
```

### View CloudWatch Dashboard

1. Go to AWS Console → CloudWatch → Dashboards
2. Find `my-awesome-service-prod`
3. You'll see:
   - Request rate
   - Error rate
   - Response time
   - Resource utilization

### Check Logs

```bash
# View recent logs
aws logs tail /ecs/my-awesome-service --follow
```

## Step 7: Test Auto-Scaling

The service automatically scales based on CPU and memory. Test it:

```bash
# Generate some load
for i in {1..1000}; do
  curl http://$SERVICE_URL/api/v1/my-endpoint &
done

# Watch tasks scale up
watch -n 5 'aws ecs describe-services \
  --cluster platform-services \
  --services my-awesome-service \
  --query "services[0].runningCount"'
```

## Common Issues and Solutions

### Issue: Security scan fails

**Solution**: Update vulnerable dependencies in `package.json`

```bash
npm audit fix
git add package.json package-lock.json
git commit -m "Fix security vulnerabilities"
git push
```

### Issue: Tests fail

**Solution**: Ensure tests pass locally first

```bash
docker build -t my-service .
docker run --rm my-service npm test
```

### Issue: Health check fails

**Solution**: Verify `/health` endpoint returns 200

```bash
docker run -d -p 8080:8080 my-service
curl http://localhost:8080/health
```

### Issue: Terraform apply fails

**Solution**: Check AWS permissions and VPC configuration

```bash
# Verify VPC exists and has proper tags
aws ec2 describe-vpcs --filters "Name=tag:Name,Values=platform-vpc"

# Verify subnets are tagged
aws ec2 describe-subnets --filters "Name=tag:Tier,Values=public"
aws ec2 describe-subnets --filters "Name=tag:Tier,Values=private"
```

## Next Steps

Now that your service is deployed:

1. **Set up monitoring**: Configure alarms in CloudWatch
2. **Add custom routes**: Implement your business logic
3. **Deploy to staging**: Use `workflow_dispatch` with environment input
4. **Add database**: Extend Terraform configuration
5. **Set up CI/CD**: Configure branch protection and review requirements

## Advanced Configuration

### Multiple Environments

```bash
# Deploy to dev
gh workflow run deploy.yml -f environment=dev

# Deploy to staging
gh workflow run deploy.yml -f environment=staging

# Deploy to prod (automatic on main branch)
git push origin main
```

### Custom Resource Sizing

Edit the Terraform configuration in your workflow:

```yaml
- name: Create Terraform configuration
  run: |
    cat > main.tf << EOF
    module "service" {
      source = "git::https://github.com/dinesh-k-elumalai/platform-golden-path.git//terraform/modules/service-scaffold?ref=v1.0.0"
      
      service_name = "my-awesome-service"
      team         = "backend"
      runtime      = "nodejs"
      environment  = "prod"
      
      # Custom sizing
      min_capacity = 4
      max_capacity = 20
      cpu          = "1024"
      memory       = "2048"
    }
    EOF
```

### Add Database

Create `infrastructure.tf` in your service repository:

```hcl
resource "aws_db_instance" "main" {
  identifier     = "my-awesome-service-db"
  engine         = "postgres"
  engine_version = "14.7"
  instance_class = "db.t3.micro"
  
  allocated_storage = 20
  storage_encrypted = true
  
  db_name  = "myservice"
  username = "admin"
  password = random_password.db_password.result
  
  vpc_security_group_ids = [aws_security_group.db.id]
  db_subnet_group_name   = aws_db_subnet_group.main.name
  
  backup_retention_period = 7
  skip_final_snapshot    = var.environment != "prod"
  
  tags = {
    Service     = "my-awesome-service"
    Environment = var.environment
  }
}

resource "random_password" "db_password" {
  length  = 32
  special = true
}

resource "aws_ssm_parameter" "db_url" {
  name  = "/my-awesome-service/database-url"
  type  = "SecureString"
  value = "postgresql://${aws_db_instance.main.username}:${random_password.db_password.result}@${aws_db_instance.main.endpoint}/${aws_db_instance.main.db_name}"
}
```

## Support

- 📚 **Documentation**: [docs/](../docs/)
- 💬 **Slack**: #platform-engineering
- 🐛 **Issues**: [GitHub Issues](https://github.com/dinesh-k-elumalai/platform-golden-path/issues)
- 📧 **Email**: platform-team@example.com

## Resources

- [Customization Guide](CUSTOMIZATION.md)
- [Troubleshooting Guide](TROUBLESHOOTING.md)
- [Migration Guide](MIGRATION.md)
- [Best Practices](BEST_PRACTICES.md)

---

**Congratulations!** 🎉 You've deployed your first service using the Golden Path. Happy shipping!
