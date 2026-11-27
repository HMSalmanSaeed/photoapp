# PhotoApp: Complete Guide (download to deployment to submission)

Course: Introduction to Cloud Computing, BCS 9A. Deadline: **Friday 27 Nov 2026**, no extension.
Final deliverable: one PDF named `RollNumber_FinalProject.pdf`.

---

## 0. What is already done / what only you can do

All code is complete and was checked with: ESLint (clean), Prettier (clean), TypeScript type-check (frontend and backend, clean) and a production `vite build` (succeeds). The AWS parts can only be proven by deploying under your own account, which you do below.

### The ONLY places you must personally change or paste something

| #   | What                                                         | Where                                                                                                              | When       |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | Your AWS access (credentials)                                | Terminal: `aws configure`                                                                                          | Step 3     |
| 2   | Google Client ID + Client Secret                             | `npx ampx sandbox secret set ...` (local) and Amplify Console > Secrets (hosted). **Never paste into code files.** | Steps 5, 8 |
| 3   | Cognito redirect URI into Google Console                     | Google Cloud Console > your OAuth client. One for sandbox, one for the live app                                    | Steps 5, 8 |
| 4   | Live Amplify URL into Google "Authorized JavaScript origins" | Google Cloud Console                                                                                               | Step 8     |
| 5   | `SNYK_TOKEN`                                                 | GitHub repo > Settings > Secrets and variables > Actions                                                           | Step 9     |
| 6   | Your GitHub repo link + live link + roll number              | Final PDF                                                                                                          | Step 12    |

You do **not** need to edit the live URL in the code. `amplify/auth/resource.ts` builds it automatically from `AWS_BRANCH` and `AWS_APP_ID`, which Amplify Hosting provides during the build.

---

## 1. What this project is

A photo-sharing app. Users sign in with Google, upload pictures and see a gallery.

| Assignment requirement                | Service                                                   | File                                                |
| ------------------------------------- | --------------------------------------------------------- | --------------------------------------------------- |
| 1. Google sign-in                     | Cognito + Google                                          | `amplify/auth/resource.ts`                          |
| 2. Groups + Post Confirmation trigger | Cognito groups (`Admins`, `Users`), Lambda                | `amplify/auth/post-confirmation/`                   |
| 3a. GraphQL API (protected)           | AppSync (data stored in DynamoDB)                         | `amplify/data/resource.ts`                          |
| 3b. REST API (protected route)        | API Gateway + Lambda + Cognito authorizer                 | `amplify/backend.ts`, `amplify/functions/rest-api/` |
| 4. Pictures                           | S3                                                        | `amplify/storage/resource.ts`                       |
| 5. CI/CD on push to main              | Amplify Hosting + GitHub                                  | `amplify.yml`                                       |
| 6. Pipeline checks                    | GitHub Actions (ESLint, Prettier, Gitleaks, CodeQL, Snyk) | `.github/workflows/ci.yml`                          |
| 7. Monitoring                         | CloudWatch logs, dashboard, alarm                         | `amplify/backend.ts`                                |
| 8. Live link                          | Amplify Hosting                                           | after deploy                                        |

Frontend: React + Vite + TypeScript (`src/`).

---

## 2. Install the tools (one time)

1. **Node.js 20 or newer** (https://nodejs.org, LTS). Check: `node -v`
2. **Git** (https://git-scm.com). Check: `git --version`
3. **AWS CLI v2** (https://aws.amazon.com/cli/). Check: `aws --version`
4. A code editor such as VS Code.
5. Accounts: **AWS** (new account gets Free Tier; needs a card), **GitHub**, **Google** (for Google Cloud Console), **Snyk** (free, sign in with GitHub at https://snyk.io).

## 3. Get AWS credentials on your computer

1. AWS Console > **IAM** > Users > Create user (e.g. `amplify-dev`) > attach policy **AdministratorAccess** (simplest for a student project) > create.
2. Open the user > Security credentials > **Create access key** > "Command Line Interface" > copy the Access key ID and Secret.
3. In a terminal run `aws configure` and paste them. Region: pick one and use it everywhere, e.g. `us-east-1` (or `eu-central-1`). Output format: `json`.
4. Verify: `aws sts get-caller-identity` shows your account.
5. Do not commit these keys anywhere.

## 4. Get the code and push it to GitHub

1. Unzip `photoapp.zip`. Open a terminal inside the `photoapp` folder.
2. `npm install` (takes a couple of minutes; creates `node_modules`).
3. On GitHub create a new repository named `photoapp`.
   - **Make it Public.** Reason: CodeQL results need either a public repo or paid GitHub Advanced Security, and the instructor/TA need access. (If you keep it private, add the instructor and TA as collaborators and expect CodeQL upload to fail.)
   - Do not tick "add README" (keep it empty).
4. Push the code:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<your-username>/photoapp.git
   git push -u origin main
   ```
   (`package-lock.json` must be committed; it is used by `npm install` in the pipelines.)
5. The first Actions run will have some red jobs (Snyk needs its token, see Step 9). That is expected for now.

## 5. Create Google OAuth credentials

1. Go to https://console.cloud.google.com > create a project (e.g. `photoapp`).
2. **APIs & Services > OAuth consent screen**: User type **External**, fill app name and your email. Under **Test users** add the Gmail accounts you will test with. (You can leave it in "Testing" mode.)
3. **Credentials > Create credentials > OAuth client ID > Web application.**
   - Authorized JavaScript origins: `http://localhost:5173`
   - Authorized redirect URIs: leave empty for now (you get the Cognito domain in Step 6). You can create it first and edit later.
4. Copy the **Client ID** and **Client secret**.

## 6. Run the backend in your personal sandbox (local test)

1. Set the two secrets (it asks you to paste the value each time):
   ```
   npx ampx sandbox secret set GOOGLE_CLIENT_ID
   npx ampx sandbox secret set GOOGLE_CLIENT_SECRET
   ```
2. Start the sandbox (leave this terminal running):
   ```
   npx ampx sandbox
   ```
   - First time it may ask to **bootstrap** your AWS account for CDK: accept.
   - It takes 5 to 10 minutes. When done it creates `amplify_outputs.json` in the project root. This file is git-ignored on purpose.
3. Open `amplify_outputs.json`, find `auth.oauth.domain` (looks like `xxxx.auth.us-east-1.amazoncognito.com`).
4. In Google Cloud Console > your OAuth client > **Authorized redirect URIs** add:
   `https://<that-domain>/oauth2/idpresponse` and save (can take a few minutes to apply).
5. In a **second terminal** in the same folder: `npm run dev`
6. Open http://localhost:5173

## 7. Test everything locally

1. Click **Sign in with Google**. You land back on the app, showing your email and `[Users]`. That shows the Post Confirmation trigger put you in the default group.
2. Type a caption, choose an image: it uploads to S3 and appears in the gallery (GraphQL record + S3 object).
3. Click **Public /health**: returns JSON. Click **Protected /whoami**: returns your email and groups (Cognito-protected REST call).
4. Prove the protection: open the `/whoami` URL (see `amplify_outputs.json` > `custom.API.photoRestApi.endpoint` + `whoami`) in a plain browser tab: you get `{"message":"Unauthorized"}`.
5. In AWS Console check: Cognito > User pools > your pool > Groups (`Admins`, `Users`) and the user inside `Users`; S3 bucket has `photos/...`; AppSync > your API; DynamoDB table `Photo`. These are screenshots for your report.
6. To show **both groups**, add a second user to `Admins` manually (Cognito > Groups > Admins > Add user to group).

Stop the sandbox with Ctrl+C when finished testing (it can be deleted later with `npx ampx sandbox delete`; this is only your temporary dev copy, separate from the real deployment).

## 8. Deploy with AWS Amplify Hosting (CI/CD, live link)

1. AWS Console > **AWS Amplify** > **Create new app** > **GitHub** > authorize > select repo `photoapp` and branch `main`. Keep the detected build settings (it uses `amplify.yml`).
2. Before the first deploy (or immediately after, then redeploy): Amplify app > **Hosting > Secrets** (or "Secret management") > add
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
     (same values as Step 5; these are the hosted equivalents of the sandbox secrets).
3. Click **Save and deploy**. Watch the pipeline: Provision > Build > Deploy > Verify. Screenshot it when green.
4. Copy the live URL, e.g. `https://main.d1234abcd.amplifyapp.com`. This is your **live link**.
5. Google Cloud Console > your OAuth client:
   - Authorized JavaScript origins: add your live URL (no trailing slash).
   - Authorized redirect URIs: add the **production** Cognito domain redirect: AWS Console > Cognito > your **production** user pool (the one from the Amplify app, not the sandbox one) > App integration > Domain, then add `https://<that-domain>/oauth2/idpresponse`.
6. Open the live URL and repeat the tests from Step 7.
7. **CI/CD proof:** make a tiny change (e.g. edit the `<h1>` text), `git push`. Amplify automatically builds and deploys. Screenshot the new build.

The callback URLs for Cognito already include your live URL automatically, nothing to edit in code.

## 9. Make the GitHub Actions checks pass (requirement 6)

The workflow `.github/workflows/ci.yml` runs on every push and pull request, with jobs: ESLint (linting), Prettier (format check), Gitleaks (secret scan), CodeQL (static analysis), Snyk (dependency scan).

1. **Snyk:** at https://snyk.io sign in with GitHub > Account settings > **Auth Token** > copy. In GitHub: repo > Settings > Secrets and variables > Actions > **New repository secret**: name `SNYK_TOKEN`, value = token.
2. **CodeQL:** repo must be public (see Step 4). If asked, enable Code scanning in Settings > Code security.
3. **Gitleaks:** no setup for personal public repos.
4. **Lint/format:** run `npm run lint` and `npm run format` locally before pushing.
5. Push a commit (or Actions tab > re-run). Screenshot the run with each job green. Also screenshot `.github/workflows/ci.yml` in the repo.
6. If a tool reports a finding: fix it, or write one or two lines in your report on what it was and why you accepted it (e.g. a transitive npm advisory with no fix; you may also lower the Snyk threshold in the workflow `--severity-threshold=high`). The assignment allows documenting findings.
7. Optional: Settings > Code security > enable **Secret scanning** and **Dependabot alerts**, mentioning that in your report.

## 10. CloudWatch monitoring (requirement 7)

1. **Logs:** CloudWatch > Logs > Log groups > the group with `rest-api` and the one with `post-confirmation`. Open a log stream and screenshot lines like `REST request GET /health`.
2. **Dashboard:** CloudWatch > Dashboards > `PhotoApp-Monitoring`. Click the app's REST buttons a few times, wait a couple of minutes, screenshot graphs.
3. **Alarm:** CloudWatch > Alarms > `PhotoApp-RestLambda-Errors`. In the live app click **/boom (demo error)** 2 to 3 times, wait 1 to 5 minutes, refresh: state turns **In alarm**. Screenshot it. (Optional: add an SNS email notification to the alarm.)

## 11. Architecture diagram (draw in draw.io or Excalidraw)

Boxes and arrows (include AWS icons):

```
GitHub repo --push--> AWS Amplify Hosting (build + deploy; React app)
GitHub repo --push--> GitHub Actions (ESLint, Prettier, Gitleaks, CodeQL, Snyk)

User browser --> Amplify Hosting (static site, CloudFront)
User browser --> Amazon Cognito (Google sign-in; groups Admins/Users)
Cognito --> Post Confirmation Lambda --> adds user to "Users" group
User browser --JWT--> AWS AppSync (GraphQL) --> DynamoDB (Photo records)
User browser --JWT--> API Gateway (REST, Cognito authorizer) --> Lambda (rest-api)
User browser --IAM creds via Cognito Identity Pool--> Amazon S3 (images)
Lambda functions, AppSync, API Gateway --> CloudWatch (logs, dashboard, alarm)
```

Label the numbered flow: 1 sign in, 2 token, 3 API calls, 4 storage, 5 monitoring.

## 12. Build the final PDF `RollNumber_FinalProject.pdf`

Put these four items in one document (Word/Google Docs), export to PDF, name it with your roll number:

1. **Architecture diagram** (Step 11).
2. **Proof of deployment:** clickable GitHub repo link (instructor and TA can open it); screenshots of the Amplify pipeline; screenshots of the Actions run with all five checks; screenshot of the workflow file in the repo; plus extra proof screenshots: Cognito groups, S3 bucket, AppSync, CloudWatch logs/dashboard/alarm.
3. **Live link:** clickable Amplify URL.
4. **One-page findings report:** in your own words: what you learned (Cognito + OAuth flow, groups and triggers, infrastructure as code with Amplify Gen 2/CDK, serverless APIs REST vs GraphQL, S3 access rules, CI/CD and security scanning, CloudWatch), problems you hit and how you solved them, and how it changed your view of cloud/serverless. Mention any scanner finding and what you did.

Open the PDF and click both links before submitting.

## 13. After submission

- Keep the deployment running until grading is done. Do not delete the Amplify app.
- Stay in the Free Tier. Set a budget alert: AWS Billing > Budgets > create a $1 budget with email alert.
- Be ready to explain every file, since the instructor may ask you to demo.

---

## Troubleshooting

| Problem                                                          | Fix                                                                                                                                                                     |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `redirect_uri_mismatch` from Google                              | The Cognito domain redirect (`https://<domain>/oauth2/idpresponse`) is missing or wrong in Google; sandbox and production domains differ, add both. Wait a few minutes. |
| "Access blocked: app not verified"                               | Add your Gmail as a Test user on the OAuth consent screen.                                                                                                              |
| `npx ampx sandbox` says credentials/region missing               | Re-run `aws configure`; check `aws sts get-caller-identity`.                                                                                                            |
| Amplify build fails with "secret not found"                      | Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in Amplify Hosting > Secrets and redeploy.                                                                            |
| Frontend error "Cannot find module amplify_outputs.json" locally | Sandbox has not finished (or not been run). Run `npx ampx sandbox` first.                                                                                               |
| `/whoami` returns 401/403 from the app                           | Sign out and sign in again (expired token); make sure you are signed in.                                                                                                |
| Image upload "Access denied"                                     | Use the app's upload button (it writes to your own `photos/<identity>/` folder); sign out/in after a fresh deploy.                                                      |
| User is in no group                                              | Only users who signed up after the trigger was deployed get one. Delete the test user in Cognito and sign in again, or add them manually.                               |
| Snyk job fails "missing token"                                   | Add `SNYK_TOKEN` secret (Step 9).                                                                                                                                       |
| CodeQL job fails to upload                                       | Make the repo public or enable code scanning.                                                                                                                           |
| Prettier job fails                                               | Run `npm run format`, commit, push.                                                                                                                                     |
| `npm ci` fails ("Missing ... from lock file")                    | Known issue with the Amplify packages; this project uses `npm install` in CI and `amplify.yml` instead. Keep `package-lock.json` committed.                             |

## Command cheat sheet

```
npm install                    # install packages
npx ampx sandbox               # personal backend in AWS (local dev)
npm run dev                    # start frontend at http://localhost:5173
npm run lint                   # ESLint
npm run format                 # Prettier fix
npm run format:check           # Prettier check (what CI runs)
npm run build                  # production build (needs amplify_outputs.json)
```
