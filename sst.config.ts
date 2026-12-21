/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "headless-cms-portfolio-generate",
      removal: input?.stage === "production" ? "retain" : "remove",
      protect: ["production"].includes(input?.stage),
      home: "aws",
    };
  },
  async run() {
    const gcp = await import("@pulumi/gcp");
    const project = "n8nproject-461516";
    const imageTag = process.env.IMAGE_TAG;
    if (!imageTag) throw new Error("Missing IMAGE_TAG");
    const apiKeys = [
      "MONGODB_URI",
      "JWT_ACCESS_SECRET",
      "JWT_REFRESH_SECRET",
      "JWT_ACCESS_EXPIRES_IN",
      "JWT_REFRESH_EXPIRES_IN",
      "SMTP_HOST",
      "SMTP_PORT",
      "SMTP_FROM",
      "SMTP_USERNAME",
      "SMTP_PASSWORD",
      "SMTP_AUTH",
      "SMTP_STARTTLS",
      "FRONTEND_URL",
      "CLOUDINARY_CLOUD_NAME",
      "CLOUDINARY_API_KEY",
      "CLOUDINARY_API_SECRET",
      "GEMINI_API_KEY",
      "GEMINI_MODEL",
    ];
    const apiEnv = apiKeys.map((name) => {
      const value = process.env[name];
      if (!value?.trim()) throw new Error(`Missing ${name}`);
      return { name, value };
    });
    const myService = new gcp.cloudrunv2.Service("MyBackendService", {
      location: "asia-southeast1", // Region Singapore
      project: project,
      ingress: "INGRESS_TRAFFIC_ALL", // allow traffic all from internet
      template: {
        serviceAccount: "headless-cms-test@n8nproject-461516.iam.gserviceaccount.com",
        vpcAccess: {
          egress: "ALL_TRAFFIC",
          networkInterfaces: [{
            network: "headless-vpc",
            subnetwork: "headless-subnet-v2",
          }]
        },
        containers: [{
          image: `asia-southeast1-docker.pkg.dev/n8nproject-461516/my-repo/headless-cms-portfolio-generate:${imageTag}`,
          ports: { containerPort: 3000 },
          envs: [
            { name: "NODE_ENV", value: $app.stage },
            ...apiEnv,
          ],
        }],
      },
    });

    new gcp.cloudrunv2.ServiceIamBinding("MyServicePublicAccess", {
      project: myService.project,
      location: myService.location,
      name: myService.name,
      role: "roles/run.invoker",
      members: ["allUsers"],
    });
  },
});
