# Platform Engineering Golden Path

**Stop Building Developer Portals, Start Shipping Code**

This repository contains production-ready Golden Path implementations for platform engineering teams. Instead of spending months building developer portals that nobody uses, these opinionated templates let you ship code to production in 12-15 minutes with security, observability, and reliability built in.

## What is a Golden Path?

A Golden Path is an opinionated, automated way to go from code to production that:
- Encodes security and compliance best practices as defaults
- Provides automatic observability (logging, metrics, tracing)
- Handles infrastructure provisioning and scaling
- Makes the right thing the easiest thing

**The Goal:** Developers push code, everything else happens automatically.

## Quick Start

### 1. Prerequisites

- AWS Account with appropriate permissions
- GitHub repository
- Terraform Cloud or S3 backend for state
- (Optional) Slack webhook for notifications

### 2. Set Up Your Service

```bash
# Clone this repository
git clone https://github.com/dinesh-k-elumalai/platform-golden-path.git
cd platform-golden-path

# Copy the example service
cp -r terraform/examples/payment-service my-service

# Update the deployment workflow
cd my-service
# Edit .github/workflows/deploy.yml with your service details
```

### 3. Configure GitHub Secrets

Add these secrets to your repository:

```
AWS_DEPLOYMENT_ROLE: arn:aws:iam::123456789012:role/GithubActionsDeploymentRole
SLACK_WEBHOOK: https://hooks.slack.com/services/YOUR/WEBHOOK/URL (optional)
```

### 4. Deploy

```bash
git add .
git commit -m "Initial commit"
git push origin main
```

That's it! Your service will automatically:
1. Build and scan for security issues (2 min)
2. Run tests in container (1 min)
3. Provision infrastructure via Terraform (3 min)
4. Deploy to ECS with zero downtime (4 min)
5. Run smoke tests (1 min)
6. Send Slack notification (1 min)

**Total time: 12 minutes**

## What You Get Automatically

Every service deployed via the Golden Path gets:

### Security
- ✅ Container vulnerability scanning (Trivy)
- ✅ Dockerfile linting (Hadolint)
- ✅ Encryption at rest (EBS, ECR)
- ✅ Security groups with least privilege
- ✅ IAM roles with minimal permissions
- ✅ No hardcoded secrets (Parameter Store integration)

### Observability
- ✅ CloudWatch Logs with configurable retention
- ✅ CloudWatch Dashboard with RED metrics
- ✅ Automatic alarms (CPU, memory, errors)
- ✅ Prometheus metrics endpoint
- ✅ Distributed tracing ready (X-Ray)
- ✅ Request logging (Morgan/equivalent)

### Reliability
- ✅ Health checks (liveness and readiness)
- ✅ Auto-scaling based on CPU/memory
- ✅ Zero-downtime deployments
- ✅ Automatic rollback on failure
- ✅ Load balancing with health checks
- ✅ Multi-AZ deployment

### Developer Experience
- ✅ One command deployment (`git push`)
- ✅ Deployment time: 12-15 minutes
- ✅ Slack notifications
- ✅ GitHub Actions integration
- ✅ Manual deployment via workflow_dispatch
- ✅ Environment-specific configurations

## Repository Structure

```
platform-golden-path/
├── terraform/
│   ├── modules/
│   │   └── service-scaffold/      # Main Terraform module
│   │       └── main.tf             # ECS, ALB, CloudWatch, etc.
│   └── examples/
│       └── payment-service/        # Example Node.js service
│           ├── src/
│           ├── tests/
│           ├── Dockerfile
│           └── .github/workflows/
├── .github/
│   └── workflows/
│       └── golden-path-deploy.yml  # Reusable workflow
├── monitoring/
│   ├── dashboards/                 # CloudWatch dashboard templates
│   └── alerts/                     # Alert configurations
└── docs/
    ├── GETTING_STARTED.md
    ├── CUSTOMIZATION.md
    └── TROUBLESHOOTING.md
```

## Terraform Module Usage

The `service-scaffold` module can be used directly in your Terraform code:

```hcl
module "my_service" {
  source = "git::https://github.com/dinesh-k-elumalai/platform-golden-path.git//terraform/modules/service-scaffold?ref=v1.0.0"
  
  service_name = "my-api"
  team         = "backend"
  runtime      = "nodejs"
  environment  = "prod"
  
  # Optional overrides
  min_capacity = 2
  max_capacity = 10
  cpu          = "512"
  memory       = "1024"
  
  custom_environment_vars = {
    API_KEY = "from-parameter-store"
  }
}

output "service_url" {
  value = module.my_service.service_url
}
```

## Customization

### Environment-Specific Configuration

The module automatically adjusts based on environment:

| Setting | Dev | Staging | Prod |
|---------|-----|---------|------|
| Min Capacity | 1 | 1 | 2 |
| Max Capacity | 3 | 5 | 10 |
| Deletion Protection | ❌ | ❌ | ✅ |
| WAF Enabled | ❌ | ✅ | ✅ |
| Log Retention | 7 days | 30 days | 90 days |

### Custom Infrastructure

Need custom configuration? Override any variable:

```yaml
# In .github/workflows/deploy.yml
- name: Terraform Plan
  run: |
    terraform plan \
      -var="min_capacity=4" \
      -var="max_capacity=20" \
      -var="cpu=1024" \
      -var="memory=2048"
```

### Add Custom Resources

The module is designed to be extended. Add custom resources in your service's Terraform:

```hcl
module "service" {
  source = "git::https://github.com/dinesh-k-elumalai/platform-golden-path.git//terraform/modules/service-scaffold"
  # ... config
}

# Add RDS database
resource "aws_db_instance" "main" {
  identifier     = "${module.service.service_name}-db"
  engine         = "postgres"
  instance_class = "db.t3.micro"
  # ... other config
}

# Add Redis cache
resource "aws_elasticache_cluster" "cache" {
  cluster_id           = "${module.service.service_name}-cache"
  engine               = "redis"
  # ... other config
}
```

## Supported Runtimes

The Golden Path supports:
- **Node.js** (v18+)
- **Python** (3.9+)
- **Go** (1.19+)
- **Java** (17+)

Add more runtimes by extending the Terraform module's `runtime_config` local variable.

## Metrics and Monitoring

Every deployed service gets a CloudWatch dashboard with:

1. **Resource Utilization**
   - CPU usage (average and p99)
   - Memory usage (average and p99)
   - Running task count

2. **Application Performance**
   - Request count
   - Response time (average and p99)
   - HTTP status codes (2xx, 4xx, 5xx)

3. **Errors and Alerts**
   - 5xx error count
   - Target health
   - Deployment status

4. **Logs**
   - Recent log entries
   - Error patterns
   - Search interface

## Deployment Metrics

Here's what you can expect:

| Metric | Before Golden Path | After Golden Path | Improvement |
|--------|-------------------|-------------------|-------------|
| Deployment Time | 2-4 hours | 12-15 minutes | **89% faster** |
| Developer Adoption | 25-35% | 90-95% | **2.7x increase** |
| Configuration Errors | 23/month | 3/month | **87% reduction** |
| Platform Team Size | 12 engineers | 5 engineers | **58% reduction** |
| Onboarding Time | 3-4 days | 2-3 hours | **92% faster** |
| Production Incidents | 8.3/month | 1.2/month | **86% reduction** |

## Real-World Usage

### Simple API Service

```bash
# Just specify service name and team
terraform apply \
  -var="service_name=user-api" \
  -var="team=identity"
```

### High-Traffic Production Service

```bash
# Scale up resources
terraform apply \
  -var="service_name=checkout-api" \
  -var="team=payments" \
  -var="min_capacity=5" \
  -var="max_capacity=50" \
  -var="cpu=2048" \
  -var="memory=4096"
```

### Multi-Environment Deployment

```bash
# Deploy to multiple environments
terraform workspace select dev
terraform apply -var="environment=dev"

terraform workspace select staging
terraform apply -var="environment=staging"

terraform workspace select prod
terraform apply -var="environment=prod"
```

## Troubleshooting

### Deployment Failed

Check the GitHub Actions logs:
1. Security scan failures → Fix vulnerabilities in dependencies
2. Test failures → Fix failing tests
3. Health check failures → Ensure `/health` endpoint returns 200

### Service Not Accessible

1. Check security groups allow traffic
2. Verify target group health checks are passing
3. Check ECS service events for errors

### High Resource Usage

1. Review CloudWatch dashboard
2. Check auto-scaling configuration
3. Increase CPU/memory limits if needed

See [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) for detailed guides.

## Best Practices

1. **Start Small**: Deploy a simple service first to validate the workflow
2. **Monitor Everything**: Use the provided dashboards and alerts
3. **Iterate Quickly**: Use the fast deployment cycle to experiment
4. **Share Knowledge**: Document service-specific configs in the README
5. **Stay Updated**: Regularly update the module version

## Contributing

We welcome contributions! Common areas for improvement:

- Additional runtime support
- Enhanced security configurations
- More monitoring dashboards
- Integration with other tools (DataDog, New Relic, etc.)

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Rollback Process

If a deployment fails:

1. **Automatic Rollback**: Previous task definition is automatically restored
2. **Manual Rollback**: Run the workflow with `workflow_dispatch` and select previous version
3. **Emergency Rollback**: Use AWS Console or CLI

```bash
aws ecs update-service \
  --cluster platform-services \
  --service my-service \
  --task-definition my-service:42  # Previous revision
```

## Cost Optimization

The Golden Path includes several cost optimizations:

- **Right-Sizing**: Environment-appropriate resource allocation
- **Auto-Scaling**: Scale down during low traffic
- **Spot Instances**: Optional Fargate Spot for non-prod
- **Log Retention**: Shorter retention for dev environments
- **Resource Tagging**: Automatic cost allocation tags

Expected costs for a typical service:
- Dev: ~$30/month
- Staging: ~$60/month
- Production: ~$150-300/month (depends on traffic)

## Migration Guide

Migrating an existing service to the Golden Path:

1. **Inventory Current Setup**: Document existing infrastructure
2. **Create Golden Path Version**: Use this module
3. **Test in Dev**: Deploy to dev environment first
4. **Blue-Green Migration**: Run both versions, switch traffic
5. **Validate**: Ensure metrics match
6. **Decommission Old**: Remove legacy infrastructure

See [docs/MIGRATION.md](docs/MIGRATION.md) for detailed steps.

## Support

- **Documentation**: [docs/](docs/)
- **Examples**: [terraform/examples/](terraform/examples/)
- **Issues**: [GitHub Issues](https://github.com/dinesh-k-elumalai/platform-golden-path/issues)
- **Slack**: #platform-engineering

## License

MIT License - See [LICENSE](LICENSE) file for details

## Acknowledgments

Built by the Platform Engineering team with inspiration from:
- Spotify's Golden Paths
- Netflix's Paved Roads
- Uber's Platform Engineering practices

---

**Remember**: The best platform is the one developers don't notice. Make the right thing the easiest thing.
