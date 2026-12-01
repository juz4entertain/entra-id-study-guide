import json
import os
import re

DATA_DIR = 'public/data'

# Rich, authentic, production-grade supplemental content tailored to each module's exact curriculum
ENRICHMENTS = {
    'module-01': {
        'target_section_code': '1.7',
        'troubleshooting': [
            {
                'issue': 'Group-Based Licensing (GBL) shows "License assignment failed — Usage location not set" on newly synced or cloud users.',
                'cause': 'Microsoft Entra ID requires the UsageLocation attribute (ISO 3166-1 alpha-2 country code such as US, GB, DE) before applying Microsoft 365 E3/E5 or Intune Suite service plans.',
                'fix': 'Set UsageLocation via Entra Admin Center or Graph PowerShell: Update-MgUser -UserId user@domain.com -UsageLocation "US", then trigger Reprocess on the license group.'
            },
            {
                'issue': 'Custom Intune RBAC role operator can view devices but cannot trigger Remote Wipe or Sync actions.',
                'cause': 'The custom role is missing the Remote Tasks permissions (Wipe, Retire, Sync device) or the target devices do not carry the matching Scope Tag assigned to the operator role assignment.',
                'fix': 'Edit the Custom Role permissions under Tenant Administration -> Roles -> All roles -> Properties -> Permissions -> Remote tasks, and verify the Scope Tag is stamped on the target device group.'
            }
        ],
        'exercises': [
            'Configure an Azure Monitor / Log Analytics alert rule that fires an email & Teams notification whenever either Break-Glass account (bg-emerg-01 or bg-emerg-02) initiates an interactive sign-in.',
            'Audit your pilot tenant license service plans using Microsoft Graph PowerShell (Get-MgSubscribedSku) and export a CSV showing available vs. consumed seats for M365 E5 and Intune Suite.'
        ],
        'qa': [
            {
                'q': 'Why should Break-Glass emergency access accounts use the initial *.onmicrosoft.com domain instead of your federated or custom domain?',
                'a': 'Using the cloud-only *.onmicrosoft.com domain removes any dependency on external DNS registrars, on-premises Active Directory, Entra Connect sync, or federated IdP (AD FS / Okta) availability during a catastrophic outage.'
            },
            {
                'q': 'How do Intune Scope Tags interact with Role-Based Access Control (RBAC) assignments in multi-region enterprises?',
                'a': 'RBAC Role Definitions determine WHICH actions an admin can perform (read, assign, wipe), while Scope Tags determine WHICH objects (devices, policies, apps) that admin can see and manage within their Scope Group boundary.'
            }
        ],
        'further_learning': [
            'Microsoft Entra Administrative Units (AUs) for delegating regional user & device administration without granting tenant-wide roles.',
            'Automating Break-Glass credential rotation and FIDO2 hardware key testing in quarterly disaster-recovery drills.'
        ]
    },
    'module-02': {
        'target_section_code': '2.7',
        'troubleshooting': [
            {
                'issue': 'Dynamic Device Group rule fails to populate newly enrolled Windows 11 laptops after Autopilot provisioning.',
                'cause': 'The dynamic membership rule uses an unsupported operator or compares device.deviceOSVersion with a mismatched prefix, or dynamic group evaluation is temporarily paused/delayed.',
                'fix': 'Validate the rule using Entra Admin Center -> Group -> Dynamic membership rules -> Validate Rules (Preview) against a known device object, and ensure syntax uses (device.deviceOSType -eq "Windows") -and (device.deviceOwnership -eq "Company").'
            },
            {
                'issue': 'Users receive "You cannot reset your own password because password reset is not properly configured for your organization" during SSPR.',
                'cause': 'The user is not in the SSPR-enabled security group, lacks the minimum required authentication methods registered, or Password Writeback is not enabled in Entra Connect for hybrid accounts.',
                'fix': 'Confirm SSPR scope under Entra -> Protection -> Password reset -> Properties, verify Authentication Methods registration, and enable Password Writeback in the Entra Connect wizard plus AD DS "Reset Password" / "Change Password" delegated permissions on the connector account.'
            }
        ],
        'exercises': [
            'Build and validate three dynamic rules in Entra ID: (1) All Windows 11 Corporate Devices, (2) All Marketing Department Cloud Users, and (3) All Autopilot Group-Tagged Devices using ZTDID physicalIds.',
            'Test Microsoft Entra Smart Lockout thresholds on a pilot user account by simulating failed sign-ins from a familiar vs. unfamiliar IP and inspecting the Entra Sign-in logs.'
        ],
        'qa': [
            {
                'q': 'What is the operational difference between a Microsoft Entra Registered device and a Microsoft Entra Joined device?',
                'a': 'Entra Registered is designed for personal BYOD endpoints where users sign in with a local/personal account and attach a work account for SSO to apps (Workplace Join). Entra Joined is for corporate-owned Windows/macOS devices where the OS itself joins Entra ID and users log into Windows directly with their corporate Entra credentials.'
            },
            {
                'q': 'Why does Windows Hello for Business (WHfB) Cloud Kerberos Trust dramatically simplify hybrid single sign-on compared to Certificate Trust?',
                'a': 'Cloud Kerberos Trust eliminates the need for an on-premises Public Key Infrastructure (AD CS), Domain Controller certificates, and user certificate enrollment for WHfB by publishing a read-only AzureADKerberos server object in AD DS that issues partial TGTs.'
            }
        ],
        'further_learning': [
            'Passkey (FIDO2) attestation enforcement and AAGUID allow-listing in the unified Entra Authentication Methods policy.',
            'Microsoft Entra External ID vs. B2B Collaboration lifecycle policies for partner accounts.'
        ]
    },
    'module-03': {
        'target_section_code': '3.9',
        'troubleshooting': [
            {
                'issue': 'Conditional Access policy requiring Compliant Device blocks a freshly enrolled Windows 11 device even though Intune shows "Compliant".',
                'cause': 'The user signed into a browser that does not pass the Primary Refresh Token (PRT) device claim (e.g., Firefox without Windows SSO enabled or Chrome without the Microsoft Single Sign-On extension), or Entra ID has not yet received the compliance state update.',
                'fix': 'Check Entra Sign-in logs -> Device Info tab to confirm Device ID and Compliance state are present. Verify dsregcmd /status shows AzureAdPrt : YES and test in Microsoft Edge with the corporate profile.'
            },
            {
                'issue': 'PIM eligible administrator cannot activate the Intune Administrator role and receives an error about Conditional Access Authentication Context.',
                'cause': 'The PIM role activation settings require an Authentication Context (such as Phishing-Resistant MFA via FIDO2/WHfB), but the admin only registered SMS or standard Authenticator push notifications.',
                'fix': 'Register a phishing-resistant authentication method (FIDO2 security key, Passkey, or Windows Hello for Business) for the admin account before activating the PIM role.'
            }
        ],
        'exercises': [
            'Run Conditional Access What If diagnostics against a pilot user from an untrusted country IP, an unmanaged iOS browser, and a compliant Windows 11 laptop, then document which policies apply in Report-Only vs. On mode.',
            'Configure a Privileged Identity Management (PIM) Access Review for all Global Administrators and Intune Administrators running quarterly with mandatory justification and auto-removal for non-respondents.'
        ],
        'qa': [
            {
                'q': 'How does Continuous Access Evaluation (CAE) revoke access faster than traditional 1-hour OAuth access token lifetimes?',
                'a': 'CAE-capable resource providers (Exchange Online, SharePoint, Teams, MS Graph) subscribe to critical security events from Entra ID (user disabled/deleted, password changed, High User Risk, IP location change outside Named Locations) and immediately reject active long-lived tokens without waiting for token expiration.'
            },
            {
                'q': 'When should an enterprise choose Microsoft Entra Cloud Sync instead of Microsoft Entra Connect Sync?',
                'a': 'Choose Entra Cloud Sync when connecting multiple disconnected AD forests without network trusts, seeking lightweight high-availability provisioning agents managed in the cloud, and when you do not require legacy Connect-only capabilities like Hybrid Entra Join device writeback or custom synchronization rules.'
            }
        ],
        'further_learning': [
            'Conditional Access Token Protection (Preview/GA) binding refresh tokens to the hardware TPM to neutralize AitM token theft.',
            'Microsoft Entra Global Secure Access (SSE) integration with Conditional Access Compliant Network checks.'
        ]
    },
    'module-04': {
        'target_section_code': '4.9',
        'troubleshooting': [
            {
                'issue': 'Windows 11 Entra Join succeeds, but the device never enrolls in Microsoft Intune (MDM URL missing in dsregcmd /status).',
                'cause': 'The user is excluded from the MDM User Scope under Entra -> Mobility (MDM and WIP) -> Microsoft Intune, lacks an Intune Plan 1 license, or hit the Enrollment Device Limit Restriction (default 5–15 devices).',
                'fix': 'Verify the user has an active Intune license, belongs to the MDM User Scope group, and check Devices -> Enrollment -> Enrollment device limit restrictions and Monitor -> Enrollment failures.'
            },
            {
                'issue': 'Apple Business Manager (ABM) devices fail to sync into Intune after 12 months with an "Invalid Token" alert.',
                'cause': 'The Apple MDM Push Certificate (APNs) or the ABM Server Token (.p7m) expired after its annual 365-day validity period.',
                'fix': 'Renew the APNs certificate using the EXACT SAME Apple ID originally used to create it (creating a new one breaks existing enrollments), and download/upload a refreshed ABM Server Token in Intune Tenant Administration -> Connectors and tokens.'
            }
        ],
        'exercises': [
            'Simulate a Windows enrollment failure by temporarily lowering a test user\'s Enrollment Device Platform Restriction to block personal Windows devices, verify the exact error code in Intune Enrollment Failures, and document the remediation.',
            'Run dsregcmd /status and mdmdiagnosticstool.exe -area DeviceEnrollment -zip C:\\Temp\\EnrollDiag.zip on WIN11-CLD01 and inspect MDMDiagReport.html to verify the MDM Enrollment ID, Tenant ID, and DM Client certificate thumbprint.'
        ],
        'qa': [
            {
                'q': 'Why is renewing the Apple MDM Push Certificate (APNs) with a different Managed Apple ID considered a critical production outage?',
                'a': 'Each APNs certificate embeds a unique Topic UID tied to the originating Apple ID. Uploading a certificate generated under a different Apple ID changes the Topic UID, causing all enrolled iOS/iPadOS/macOS devices to lose push communication with Intune and requiring full re-enrollment.'
            },
            {
                'q': 'What is the operational difference between Android Enterprise Personally-Owned Work Profile and Corporate-Owned Fully Managed enrollment?',
                'a': 'Personally-Owned Work Profile creates an isolated, encrypted work container for corporate apps and data while preserving user privacy on personal apps and photos. Fully Managed grants IT full device-level control, kiosk/policy enforcement, factory reset protection, and zero personal profile separation.'
            }
        ],
        'further_learning': [
            'macOS Platform SSO (PSSO) with Secure Enclave keys for passwordless Entra authentication on Apple Silicon Macs.',
            'Intune Device Enrollment Manager (DEM) limitations vs. Windows Autopilot and Apple ADE for large-scale provisioning.'
        ]
    },
    'module-05': {
        'target_section_code': '5.9',
        'troubleshooting': [
            {
                'issue': 'Two Settings Catalog profiles target the same Windows 11 endpoint with conflicting values for Screen Lock Timeout, resulting in a "Conflict" status in Intune.',
                'cause': 'Both profiles are assigned to overlapping groups containing the same device or user without an exclusion or Intune Assignment Filter separating them.',
                'fix': 'In Intune -> Device -> Device configuration -> select the conflicting setting to identify both competing policies. Consolidate into a single Settings Catalog baseline or apply a mutually exclusive Intune Assignment Filter.'
            },
            {
                'issue': 'Cloud LAPS password fails to rotate on WIN11-CLD01 and Event Viewer shows Windows LAPS Event ID 10023.',
                'cause': 'The designated local administrator account (e.g., LapsAdmin) does not exist on the machine or the tenant-wide Entra ID Device Settings toggle "Enable Microsoft Entra Local Administrator Password Solution (LAPS)" is still set to No.',
                'fix': 'Enable LAPS in Entra Admin Center -> Devices -> Device settings, verify the custom local admin account was created via Account Protection / Settings Catalog before LAPS policy targets it, and trigger an Intune Sync.'
            }
        ],
        'exercises': [
            'Create an Intune Assignment Filter targeting only Virtual Machines ((device.model -contains "Virtual") -or (device.manufacturer -eq "Microsoft Corporation")) and attach it in Exclude mode to a BitLocker hardware-only policy.',
            'Configure a Custom Compliance Policy with a PowerShell discovery script verifying that a specific corporate security agent service is running, pair it with a JSON rules file, and validate Non-Compliant -> Grace Period -> Email Notification actions.'
        ],
        'qa': [
            {
                'q': 'Why are Intune Assignment Filters significantly faster and more scalable than creating dozens of Entra Dynamic Device Groups?',
                'a': 'Entra Dynamic Groups evaluate asynchronously in Entra ID (often taking minutes to hours during high churn), whereas Intune Assignment Filters evaluate synchronously in real time at device check-in directly inside the Intune assignment engine.'
            },
            {
                'q': 'What does "policy tattooing" mean in Windows MDM/GPO management, and how do you safely remediate a tattooed CSP setting?',
                'a': 'Policy tattooing occurs when unassigning a profile leaves the configured registry or CSP value permanently stamped on the endpoint instead of reverting to the Windows default. To remediate it, explicitly deploy a new policy setting the desired default/disabled state rather than simply deleting the original assignment.'
            }
        ],
        'further_learning': [
            'Endpoint Privilege Management (EPM) Support-Approved Elevation workflows and file-hash vs. certificate-publisher elevation rules.',
            'Intune Cloud PKI two-tier Root + Issuing CA architecture vs. on-premises NDES/SCEP connector retirement.'
        ]
    },
    'module-06': {
        'target_section_code': '6.11',
        'review_section_code': '6.12',
        'troubleshooting': [
            {
                'issue': 'BitLocker silent encryption fails on WIN11-CLD01 with error 0x80280036 or "TPM is not ready" in BitLocker-API Operational Event Log.',
                'cause': 'The VM lacks an initialized vTPM 2.0, Secure Boot is disabled, Windows Recovery Environment (WinRE) is disabled, or the policy prompts for a startup PIN (which blocks silent encryption).',
                'fix': 'Verify Get-Tpm shows TpmPresent: True and TpmReady: True, confirm reagentc /info shows Windows RE status: Enabled, set "Require additional authentication at startup" to Not Configured/Disabled for silent enablement, and ensure Recovery Password escrow to Entra ID is enabled.'
            },
            {
                'issue': 'Microsoft Defender for Endpoint EDR onboarding profile reports "Succeeded" in Intune, but the device never appears in security.microsoft.com.',
                'cause': 'The Sense service failed to reach Defender cloud telemetry URLs due to SSL inspection/proxy interference, or the Intune-to-Defender service connector is disabled.',
                'fix': 'Verify Get-Service Sense is Running, test connectivity with the MDE Client Analyzer tool, bypass TLS inspection for *.endpoint.security.microsoft.com, and confirm the Intune connection is On in Defender Portal -> Settings -> Endpoints -> Advanced features.'
            },
            {
                'issue': 'Enabling Attack Surface Reduction (ASR) rules immediately breaks legacy Excel macros and line-of-business PDF tools.',
                'cause': 'ASR rules were deployed directly in Block mode instead of staged in Audit mode to identify legitimate child processes and macro behaviors.',
                'fix': 'Switch affected ASR GUIDs to Audit mode, query DeviceEvents where ActionType startswith "Asr" in Defender Advanced Hunting over 14 days, add scoped ASR-only path/certificate exclusions, then promote back to Block mode.'
            },
            {
                'issue': 'Defender Machine Risk Score spikes to High during a simulated attack, yet the user can still access SharePoint Online.',
                'cause': 'Either the Intune Compliance Policy lacks a "Require the device to be at or under the Machine Risk Score" setting, or Conditional Access does not enforce "Require device to be marked as compliant".',
                'fix': 'Set Maximum allowed Machine Risk Score = Medium (or Low) in Intune Windows Compliance Policy, verify Defender-to-Intune partner compliance integration is Active, and enforce Device Compliance in Conditional Access.'
            }
        ],
        'exercises': [
            'Deploy Microsoft Defender ASR rules in Audit mode to a pilot group, run a harmless Office/PowerShell test, and write a Defender Advanced Hunting KQL query on DeviceEvents to surface the exact ASR audit telemetry.',
            'Validate BitLocker key escrow end-to-end: run manage-bde -protectors -get C: on WIN11-CLD01, copy the Numerical Password ID, and confirm the matching 48-digit Recovery Key ID is escrowed under Entra ID -> Devices -> BitLocker keys.',
            'Trigger a Defender Vulnerability Management (DVM) Security Recommendation remediation task from security.microsoft.com to Intune Endpoint Security -> Security tasks and track it from Pending to Completed.'
        ],
        'qa': [
            {
                'q': 'Why should Security Baselines NOT be deployed simultaneously alongside identical overlapping Endpoint Security Antivirus, Firewall, and BitLocker profiles without conflict auditing?',
                'a': 'Intune Security Baselines bundle hundreds of settings into one monolithic template. If a separate Endpoint Security policy sets a different value for the same CSP node, Windows MDM enters a Conflict state and may fall back to an unpredictable or insecure default. Modern best practice is to use modular Endpoint Security / Settings Catalog profiles or explicitly align overlapping baseline settings.'
            },
            {
                'q': 'How does Tamper Protection defend Microsoft Defender against ransomware that has already gained SYSTEM privileges?',
                'a': 'Tamper Protection locks critical Defender registry keys, services (WinDefend, Sense), and filter drivers at the kernel/ELAM level so only cryptographically signed cloud instructions delivered via Intune or Microsoft Defender for Endpoint can alter security settings—blocking local admins, Group Policy, and NT AUTHORITY\\SYSTEM.'
            },
            {
                'q': 'What is the difference between Device Control Reusable Settings (Device Groups) and legacy BitLocker Removable Drive Deny Write policies?',
                'a': 'Reusable Settings in Intune Endpoint Security -> Attack Surface Reduction allow granular hardware ID, Vendor ID (VID), Product ID (PID), and Serial Number allow/deny matrices with audit logging, whereas legacy Deny Write Access only enforces encryption on any attached USB mass storage device.'
            },
            {
                'q': 'When configuring Windows Defender Firewall via Intune Endpoint Security, how do you prevent Intune rules from wiping out local application rules created by MSI installers?',
                'a': 'Enable "Allow Local Policy Merge" (PolicyRulesFromGroupPolicyMerged / PolicyRulesFromLocalPolicyMerged) inside the Firewall profile settings for Domain and Private profiles while keeping Public profile strictly locked down.'
            }
        ],
        'further_learning': [
            'Microsoft Defender for Endpoint Security Settings Management (MDE-Attach) for managing Windows Servers without full Intune MDM enrollment.',
            'Windows Defender Application Control (WDAC) / App Control for Business managed installer policies via Intune.',
            'Microsoft Defender Exploit Protection XML policy tuning for custom enterprise line-of-business binaries.'
        ]
    },
    'module-07': {
        'target_section_code': '7.10',
        'review_section_code': '7.11',
        'troubleshooting': [
            {
                'issue': 'Win32 app installation succeeds on the endpoint, yet Intune Company Portal displays "Failed — The application was not detected after installation completed (0x87D1041C)".',
                'cause': 'The Detection Rule checks the wrong registry hive (32-bit WOW6432Node vs. 64-bit), wrong file path/version operator, or the installer spawned an asynchronous child process and exited 0 before files finished writing.',
                'fix': 'Inspect C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs\\IntuneManagementExtension.log for the exact Detection Rule evaluation output. Verify "Associated with a 32-bit app on 64-bit clients" matches the binary architecture, and wrap asynchronous installers with Start-Process -Wait in PowerShell.'
            },
            {
                'issue': 'Win32 app stuck on "Downloading" or fails with error 0x87D30067 (Hash validation failure) during content staging.',
                'cause': 'A corporate web proxy/firewall altered the encrypted .intunewin blob, antivirus quarantined the extracted staging folder under C:\\Windows\\IMECache, or Delivery Optimization failed to fetch the chunk.',
                'fix': 'Exclude C:\\Windows\\IMECache and C:\\Program Files (x86)\\Microsoft Intune Management Extension from aggressive third-party AV scanning, verify Intune CDN endpoints (*.manage.microsoft.com, *.blob.core.windows.net) bypass SSL inspection, and restart the IntuneManagementExtension service.'
            },
            {
                'issue': 'iOS/Android MAM-WE App Protection Policy does not trigger PIN prompt or block Copy/Paste on a personal BYOD phone.',
                'cause': 'The user is not targeted by the App Protection Policy with "Target to apps on all device types = Yes" (or Unmanaged), the Microsoft Authenticator / Company Portal broker app is missing, or the user signed into Outlook with a personal account instead of their Entra work UPN.',
                'fix': 'Confirm App Protection Policy assignment targets the user group with Device Types = Unmanaged, verify Microsoft Authenticator (iOS) or Company Portal (Android) is installed (without enrolling), and check Intune -> Apps -> Monitor -> App protection status.'
            },
            {
                'issue': 'Microsoft 365 Apps for Enterprise deployment conflicts with pre-installed OEM consumer Office trials on new Windows 11 laptops.',
                'cause': 'The OEM image ships with multi-language consumer Click-to-Run Office packages that block Enterprise Semi-Annual/Current Channel installation.',
                'fix': 'Set "Remove other versions of Office (MSI)" and add <RemoveMSI /> plus uninstall cleanup in your ODT XML configuration, or deploy a Pre-Install Win32/Remediations scrub script prior to M365 Apps assignment.'
            }
        ],
        'exercises': [
            'Package a real utility (such as 7-Zip or Notepad++) using IntuneWinAppUtil.exe with an install wrapper script, a PowerShell Custom Detection Script checking exact file version >= target, and an explicit Uninstall command; deploy as Available to Company Portal and verify installation + clean uninstall.',
            'Configure a Win32 App Supersedence chain (v1 -> v2 with "Uninstall previous version = Yes") and observe the live upgrade sequence inside IntuneManagementExtension.log.',
            'Build an App Protection Policy (MAM-WE) for iOS and Android blocking Save As to personal cloud storage, restricting Cut/Copy/Paste to Policy-Managed Apps Only, and blocking screenshots on Android; validate with a test BYOD account.'
        ],
        'qa': [
            {
                'q': 'Why should you NEVER mix Line-of-Business (LOB .msi) apps and Win32 (.intunewin) apps during Windows Autopilot Enrollment Status Page (ESP) provisioning?',
                'a': 'LOB MSI apps are installed by the native Windows MDM engine while Win32 apps are installed by the Intune Management Extension (IME). Both engines invoke msiexec.exe independently and lack mutual locking, frequently triggering Windows Installer error 1618 ("Another installation is already in progress") and failing Autopilot ESP.'
            },
            {
                'q': 'What is the maximum file size supported for a Win32 (.intunewin) package in Microsoft Intune, and how does IME optimize bandwidth for large apps?',
                'a': 'Intune supports Win32 packages up to 30 GB (expanded from the legacy 8 GB limit). The Intune Management Extension leverages Windows Delivery Optimization (DO) peer-to-peer caching and Microsoft Connected Cache (MCC) so endpoints on the same subnet share downloaded content chunks.'
            },
            {
                'q': 'How does Conditional Access "Require App Protection Policy" protect corporate email on an unenrolled personal smartphone?',
                'a': 'Entra Conditional Access verifies that the mobile client (such as Outlook or Teams) has checked in through the Entra broker (Authenticator on iOS / Company Portal on Android) and actively applied the Intune MAM App Protection Policy before issuing an OAuth access token—blocking native mail clients and unmanaged browsers.'
            },
            {
                'q': 'When configuring Win32 App Dependencies vs. Supersedence, what is the architectural distinction?',
                'a': 'Dependencies ensure prerequisite components (such as Visual C++ Redistributable or .NET Runtime) are automatically installed BEFORE the primary app installs. Supersedence replaces or upgrades an older version of the same application with a newer version, optionally uninstalling the legacy release first.'
            }
        ],
        'further_learning': [
            'Enterprise App Management (Intune Suite) pre-packaged catalog apps with automated CVE patching and supersedence.',
            'Windows Package Manager (winget) integration via Microsoft Store App (new) in Intune.',
            'Apple Declarative Device Management (DDM) app lifecycle reporting for iOS 18+ and macOS 15+.'
        ]
    },
    'module-08': {
        'target_section_code': '8.10',
        'review_section_code': '8.11',
        'troubleshooting': [
            {
                'issue': 'Windows 11 endpoints assigned to a Windows Update for Business Ring still scan an old on-premises WSUS server instead of Microsoft Update.',
                'cause': 'Legacy Active Directory Group Policies ("Specify intranet Microsoft update service location") are still tattooed in HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate, overriding WUfB cloud servicing.',
                'fix': 'Remove the WSUS GPO, clear the WUServer/WUStatusServer registry keys via an Intune Remediation script, enable "UseUpdateClassPolicySource" (Dual Scan disabled -> Cloud), and verify UpdateOrchestrator scans Windows Update.'
            },
            {
                'issue': 'Feature Update Policy targeting Windows 11 24H2 never offers the upgrade to eligible Windows 11 23H2 machines.',
                'cause': 'The device lacks Windows Diagnostic Data set to Required (Telemetry = 1) or "Allow Device Name in Diagnostic Data", or the Quality/Feature Update Ring still has a Feature Update Deferral > 0 days (which delays the Feature Update Policy).',
                'fix': 'Set Feature Update Deferral Period = 0 days in the Update Ring whenever using Feature Update Policies, ensure Windows Telemetry is set to Required, and confirm the Microsoft Account Sign-In Assistant / Diagnostic Data services are running.'
            },
            {
                'issue': 'Expedited Zero-Day Quality Update takes hours to trigger on pilot devices.',
                'cause': 'The Update Health Tools (Microsoft Update Health Service — uhssvc) is missing or stopped, or devices cannot reach the Windows Update Deployment Service (WUDS) expedite endpoints.',
                'fix': 'Verify the uhssvc service is installed and running, confirm devices are Entra/Hybrid Joined with active Intune licensing, and check the Expedite Update Report under Intune -> Reports -> Windows updates.'
            },
            {
                'issue': 'Delivery Optimization shows 0% Peer-to-Peer savings in a branch office with 50 Windows 11 laptops.',
                'cause': 'All laptops are on VPN or isolated client-isolation Wi-Fi VLANs where peer-to-peer TCP port 7680 traffic is blocked, or Download Mode is set to HTTP Only (0).',
                'fix': 'Configure Download Mode = 1 (HTTP blended with peering behind same NAT) or Mode = 2 (Group ID peering via DHCP Option/Group ID GUID), allow TCP 7680 locally, and monitor Get-DeliveryOptimizationStatus.'
            }
        ],
        'exercises': [
            'Design a 4-ring Windows Update for Business servicing architecture (Ring 0 IT Canary: 0-day deferral, Ring 1 Early Adopters: 3 days, Ring 2 Broad Production: 7 days, Ring 3 Mission-Critical: 14 days) with matching Auto-Restart Deadlines and Grace Periods.',
            'Run Get-DeliveryOptimizationStatus and Get-DeliveryOptimizationPerfSnap on WIN11-CLD01 after downloading an Intune Win32 app and Windows Quality Update to measure BytesFromPeers vs. BytesFromHttp.',
            'Create an Apple Declarative Software Update policy for macOS/iOS enforcing a target OS version and local-time installation deadline without requiring legacy MDM polling.'
        ],
        'qa': [
            {
                'q': 'Why must Feature Update Deferral Days in a Windows Update Ring be set to 0 when you manage OS versions with a Windows Feature Update Policy?',
                'a': 'WUfB evaluates both policies cumulatively. If a Feature Update Policy targets Windows 11 24H2 while the Update Ring also sets a 60-day feature deferral, the Windows Update Deployment Service waits an extra 60 days after release before offering the update—breaking predictable version pinning.'
            },
            {
                'q': 'How does Windows Autopatch differ operationally from manually configured Windows Update for Business rings?',
                'a': 'Windows Autopatch is a managed cloud service built on top of WUfB that automatically creates and maintains dynamic deployment rings (Test, First, Fast, Broad), monitors update health telemetry in real time, automatically halts rollouts on regression signals, and covers Windows Quality/Feature updates, Drivers, Firmware, Microsoft 365 Apps, Edge, and Teams.'
            },
            {
                'q': 'What are Safeguard Holds in Windows Update for Business, and how can you inspect which devices are held back?',
                'a': 'Safeguard Holds are Microsoft-managed compatibility blocks preventing a Feature Update from installing on devices with known driver, firmware, or application regressions. You can inspect exact Safeguard Hold IDs and affected device counts in Windows Update for Business Reports (Azure Log Analytics).'
            },
            {
                'q': 'Why does Apple recommend migrating from legacy MDM Software Update commands to Declarative Device Management (DDM) software update enforcement?',
                'a': 'DDM shifts state evaluation onto the Apple device itself—the device autonomously downloads, notifies the user with native countdown prompts, and enforces the target OS version by the exact local deadline even if temporarily offline from the MDM server.'
            }
        ],
        'further_learning': [
            'Windows Driver & Firmware Update Management (Manual Approval vs. Automatic Deployment policies) in Intune.',
            'Microsoft Connected Cache (MCC) for Enterprise Linux/Windows nodes to offload WAN bandwidth for Intune Win32 and WUfB traffic.',
            'Windows Hotpatching for Enterprise (rebootless monthly security updates on Windows 11 Enterprise 24H2+).'
        ]
    },
    'module-09': {
        'target_section_code': '9.9',
        'review_section_code': '9.10',
        'troubleshooting': [
            {
                'issue': 'Windows Autopilot Enrollment Status Page (ESP) times out during Device Setup with error 0x81036502.',
                'cause': 'A blocking Win32 app failed installation or detection, or a required app/certificate triggered an unexpected intermediate reboot during Device Setup.',
                'fix': 'Press Shift+F10 at the ESP screen, run Get-AutopilotDiagnosticsCommunity (or inspect C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs\\IntuneManagementExtension.log) to pinpoint the exact blocking App GUID, and limit ESP blocking apps to 4–6 mission-critical essentials.'
            },
            {
                'issue': 'Hardware Hash upload fails in Intune with error 806 (ZtdDeviceAlreadyAssigned) or 808 (ZtdDeviceAssignedToOtherTenant).',
                'cause': 'The device hardware hash is already registered in your tenant (806) or still registered to a previous organization or OEM reseller tenant (808).',
                'fix': 'For 806, search Devices -> Enrollment -> Windows -> Devices by Serial Number. For 808, contact the previous tenant admin to deregister the device or open a Microsoft Support deregistration ticket with proof of purchase invoice.'
            },
            {
                'issue': 'Autopilot Pre-Provisioning (White Glove) or Self-Deploying mode fails immediately on a Hyper-V VM with error 0x800705B4 (TPM attestation timeout).',
                'cause': 'Classic Autopilot Self-Deploying and Pre-Provisioned modes require hardware-backed physical TPM 2.0 attestation (EKCert chain); Hyper-V virtual TPMs cannot pass cloud TPM attestation.',
                'fix': 'Use User-Driven Autopilot (or Autopilot Device Preparation / APv2) for Hyper-V virtual lab VMs, and validate Pre-Provisioning / Self-Deploying profiles exclusively on supported physical TPM 2.0 hardware.'
            },
            {
                'issue': 'Autopilot Hybrid Entra Join stalls indefinitely at "Waiting for the domain controller" (error 80070774) during OOBE.',
                'cause': 'The device lacks line-of-sight connectivity to an on-premises Domain Controller, the Intune Connector for Active Directory (ODJ Connector) lacks Delegate Control permissions on the target OU, or "Skip domain connectivity check" is misconfigured without VPN.',
                'fix': 'Verify the ODJ Connector service is Active in Intune, confirm the connector server computer object has Create/Delete Computer Objects rights on the target OU, and check ODJConnectorSvc logs in Event Viewer. Prefer Cloud-Native Entra Join whenever possible.'
            }
        ],
        'exercises': [
            'Harvest the 4K Hardware Hash from WIN11-CLD01 at OOBE (Shift+F10) using Get-WindowsAutopilotInfo -Online -GroupTag "CORP-SECURE-W11", verify Dynamic Group membership propagation, and complete a zero-touch User-Driven Entra Join.',
            'Run Get-AutopilotDiagnostics (from PowerShell Gallery) immediately after OOBE completes to generate a phase-by-phase timeline breakdown of ESP Device Preparation, Device Setup, and Account Setup durations.',
            'Build a next-generation Windows Autopilot Device Preparation (APv2) policy targeting an assigned Entra Device Group with 3 mandatory apps and 1 PowerShell script, and compare provisioning speed against classic ESP.'
        ],
        'qa': [
            {
                'q': 'What architectural problems does Windows Autopilot Device Preparation (APv2) solve compared to classic Autopilot?',
                'a': 'APv2 eliminates the mandatory 4K Hardware Hash registration workflow for corporate identifiers, removes the legacy ESP timeout ambiguity by monitoring up to 10 explicit apps and 10 scripts in real time, uses assigned device groups instead of slow dynamic group propagation, and provides granular live deployment monitoring.'
            },
            {
                'q': 'Why is Microsoft strongly recommending Cloud-Native Microsoft Entra Join over Hybrid Entra Join for all new Windows Autopilot deployments?',
                'a': 'Cloud-Native Entra Join requires zero line-of-sight to on-premises Domain Controllers, eliminates ODJ Connector failure points, enables instant provisioning from any home/remote internet connection, still accesses on-premises SMB file shares seamlessly via Cloud Kerberos Trust, and cuts OOBE provisioning time dramatically.'
            },
            {
                'q': 'How does the Autopilot Group Tag attribute power zero-touch persona-based deployment?',
                'a': 'During hardware hash ingestion (by OEM or IT), a string such as CORP-EXEC-W11 or KIOSK-RETAIL is stamped into the Entra device physicalIds ([OrderID]:...). Dynamic Entra device groups automatically match that OrderID to assign persona-specific Autopilot profiles, naming templates, compliance policies, and apps before the user ever opens the laptop.'
            },
            {
                'q': 'In Windows 365 Cloud PC Enterprise provisioning, what is the architectural difference between Microsoft Hosted Network (MHN) and Azure Network Connection (ANC)?',
                'a': 'Microsoft Hosted Network provisions Cloud-Native Entra Joined Cloud PCs entirely on Microsoft-managed virtual networking with zero Azure subscription/VNet overhead. Azure Network Connection injects Cloud PC vNICs directly into your corporate Azure VNet (required for Hybrid Entra Join or private ExpressRoute/VPN routing to on-premises resources).'
            }
        ],
        'further_learning': [
            'Windows Autopilot Device Preparation (APv2) Corporate Device Identifiers (Manufacturer, Model, Serial Number CSV upload).',
            'Windows 365 Frontline (Dedicated & Shared modes) and Windows 365 Boot / Switch for shared kiosk and shift-worker fleets.',
            'Autopilot Reset vs. Fresh Start vs. Intune Wipe — exact behavioral differences for device reprovisioning.'
        ]
    },
    'module-10': {
        'target_section_code': '10.7',
        'review_section_code': '10.8',
        'troubleshooting': [
            {
                'issue': 'Intune Proactive Remediation detection script works locally in PowerShell ISE, but reports "Failed" or writes to the wrong registry hive when deployed by Intune.',
                'cause': 'The Remediation package ran with "Run script in 64-bit PowerShell Host = No" (defaulting to 32-bit SysWOW64 redirection), or ran in User context instead of SYSTEM context while trying to edit HKLM.',
                'fix': 'Set "Run script in 64-bit PowerShell Host = Yes" and "Run this script using the logged-on credentials = No" (SYSTEM) in the Remediation settings, and inspect AgentExecutor.log for exact stdout/stderr output.'
            },
            {
                'issue': 'Microsoft Graph PowerShell SDK script returns "403 Forbidden — Insufficient privileges to complete the operation" on Get-MgDeviceManagementManagedDevice.',
                'cause': 'The authenticated session or Entra App Registration lacks the required Graph permission scope (DeviceManagementManagedDevices.Read.All) or admin consent was not granted.',
                'fix': 'Reconnect with explicit scopes: Connect-MgGraph -Scopes "DeviceManagementManagedDevices.Read.All", or for headless automation grant Application permission + Admin Consent on the Entra App Registration / Managed Identity.'
            },
            {
                'issue': 'Microsoft Graph REST/SDK bulk device query returns only 1,000 devices out of a 12,000-device fleet.',
                'cause': 'Microsoft Graph paginates large collections using @odata.nextLink, and the script omitted -All or manual pagination loops.',
                'fix': 'Pass the -All parameter in Graph SDK v2 cmdlets (Get-MgDeviceManagementManagedDevice -All) and apply server-side $filter/$select query parameters to minimize payload size and avoid 429 throttling.'
            },
            {
                'issue': 'PowerShell Platform Script fails to re-run after an administrator updates a broken script on endpoints where it previously succeeded.',
                'cause': 'Intune Platform Scripts (Devices -> Scripts and remediations -> Platform scripts) run once per device by design and only retry on failure (up to 3 times); they do not enforce continuous drift checks.',
                'fix': 'Migrate recurring configuration checks and self-healing logic to Intune Remediations (Proactive Remediations) with a scheduled Detection (exit 0/1) + Remediation script pair.'
            }
        ],
        'exercises': [
            'Author a complete Intune Remediation pair that detects if Windows Firewall is disabled on any profile (exit 1) and automatically re-enables all three profiles plus logs an Event Viewer entry (exit 0).',
            'Write a Microsoft Graph PowerShell SDK v2 script using Invoke-MgGraphRequest with pagination that exports all non-compliant Windows devices along with their primary user UPN, OS version, and last sync timestamp to CSV.',
            'Configure an Entra App Registration with Certificate-Based Authentication (or Azure Automation Managed Identity) granted least-privilege DeviceManagementManagedDevices.ReadWrite.All to automate stale device retirement (>90 days inactive).'
        ],
        'qa': [
            {
                'q': 'What exact exit codes drive the Intune Proactive Remediations detection and remediation engine?',
                'a': 'In the Detection script, exit 0 signals "Compliant / No issue detected" so the Remediation script is skipped. Exit 1 signals "Non-Compliant / Issue detected", triggering the Intune Management Extension to immediately execute the paired Remediation script and report Pre/Post remediation stdout strings back to Intune.'
            },
            {
                'q': 'Why should production Microsoft Graph automation use Managed Identities or Certificate-Based App Registrations instead of interactive user sign-ins or client secrets?',
                'a': 'Interactive logins break under MFA/Conditional Access and tie automation to a human lifecycle; client secrets are static passwords prone to leakage and expiry outages. Managed Identities eliminate stored credentials altogether, and X.509 certificates provide strong asymmetric authentication.'
            },
            {
                'q': 'How do you prevent HTTP 429 (Too Many Requests) throttling when running Microsoft Graph scripts against 50,000 managed endpoints?',
                'a': 'Use $select to request only required properties, apply $filter server-side, leverage Graph JSON batching ($batch — up to 20 requests per HTTP call), respect the Retry-After response header with exponential backoff, or use the Intune Export Jobs API for massive fleet snapshots.'
            },
            {
                'q': 'Which client-side log file captures stdout, stderr, and exit codes for Windows PowerShell Platform Scripts and Proactive Remediations?',
                'a': 'C:\\ProgramData\\Microsoft\\IntuneManagementExtension\\Logs\\AgentExecutor.log records script execution context, exit codes, and execution output, while IntuneManagementExtension.log tracks policy polling and scheduling.'
            }
        ],
        'further_learning': [
            'Intune Export Jobs Graph API (/deviceManagement/reports/exportJobs) for high-speed fleet telemetry extraction.',
            'Event-driven Intune automation using Azure Logic Apps, Power Automate, and Microsoft Graph Change Notifications (Webhooks).',
            'Infrastructure-as-Code (IaC) for Intune & Entra ID using Microsoft365DSC and GitHub Actions CI/CD pipelines.'
        ]
    },
    'module-11': {
        'target_section_code': '11.8',
        'review_section_code': '11.9',
        'troubleshooting': [
            {
                'issue': 'Hybrid Entra Join shows AzureAdJoined : NO in dsregcmd /status on WIN11-HYB01 even after Entra Connect synced the computer object.',
                'cause': 'The Service Connection Point (SCP) in Active Directory is misconfigured, the computer object is in an OU excluded from Entra Connect sync, or the Automatic-Device-Join scheduled task failed to reach enterpriseregistration.windows.net.',
                'fix': 'Verify the SCP under CN=62a0ff2e-97b9-4513-943f-0d221bd30080,CN=Device Registration Configuration in AD, confirm the computer OU is synced in Entra Connect, run dsregcmd /debug /join as SYSTEM, and inspect User Device Registration/Admin Event Logs.'
            },
            {
                'issue': 'MECM Co-Managed device refuses to apply an Intune Compliance Policy even though the device appears in both ConfigMgr and Intune.',
                'cause': 'The Co-Management Compliance Policies workload slider in Configuration Manager is still set to "Configuration Manager" (or "Pilot Intune" without the device belonging to the pilot collection).',
                'fix': 'In MECM Console -> Administration -> Cloud Services -> Cloud Attach -> CoMgmtSettingsProd -> Workloads, verify Compliance Policies is shifted to Pilot Intune (and device is in the pilot collection) or Intune, then run Machine Policy Retrieval & Evaluation Cycle.'
            },
            {
                'issue': 'Group Policy Analytics reports 20% of imported GPO settings as "Not Supported" during migration to Intune.',
                'cause': 'The legacy GPO contains domain-only preferences (drive mappings via GPP, legacy login scripts, third-party ADMX templates not yet uploaded, or deprecated Windows 7 settings).',
                'fix': 'Upload custom vendor ADMX/ADML files into Intune Import ADMX, replace GPP drive mappings with modern SharePoint/OneDrive Known Folder Move or PowerShell Remediations, and discard obsolete OS settings rather than lifting-and-shifting technical debt.'
            },
            {
                'issue': 'Microsoft 365 Lighthouse fails to display a customer tenant\'s Intune compliance posture for an MSP technician.',
                'cause': 'The GDAP (Granular Delegated Admin Privileges) relationship with the customer tenant is missing the Intune Administrator or Security Reader Entra role, or expired.',
                'fix': 'Establish an active GDAP relationship in Partner Center including Intune Administrator and Security Reader roles, assign the technician to the corresponding Partner security group, and wait for Lighthouse tenant sync.'
            }
        ],
        'exercises': [
            'Export an Active Directory GPO XML backup from DC01 (Get-GPOReport -All -ReportType Xml), import it into Intune -> Devices -> Group Policy analytics, review MDM Support %, and click Migrate to auto-generate a Settings Catalog profile.',
            'Inspect the Registry and Event Viewer on WIN11-HYB01 to trace the full Hybrid Entra Join handshake (SCP discovery -> userCertificate attribute write -> Entra Connect sync -> PRT issuance) and verify MDMWinsOverGP precedence.',
            'Draft a phased 90-day MECM-to-Intune Co-Management workload cutover plan ordering all 7 workloads (Compliance, Device Configuration, Endpoint Protection, Resource Access, Windows Update, Client Apps, Office Click-to-Run) by lowest user disruption risk.'
        ],
        'qa': [
            {
                'q': 'What is the architectural difference between MECM Tenant Attach and full Co-Management?',
                'a': 'Tenant Attach connects the MECM site server to the Intune cloud console without enrolling endpoints into Intune MDM—enabling cloud remote actions (CMPivot, Run Scripts, Sync Policy) on ConfigMgr clients. Full Co-Management enrolls Windows clients into Intune MDM concurrently so you can progressively shift management workloads (Compliance, Updates, Endpoint Protection, Apps) from MECM to Intune.'
            },
            {
                'q': 'How does the ControlPolicyConflict / MDMWinsOverGP CSP behave during a GPO-to-Intune migration, and what is its critical limitation?',
                'a': 'MDMWinsOverGP tells Windows to prefer the Intune MDM setting whenever both a Group Policy Object and an Intune MDM policy configure the exact same Policy CSP area. However, it ONLY applies to settings backed by the Policy CSP—it does NOT override legacy Group Policy Preferences (GPP), Security Options, or non-Policy-CSP settings.'
            },
            {
                'q': 'Why does Microsoft recommend retiring Hybrid Entra Join on new builds and using Cloud-Native Entra Join with Cloud Kerberos Trust instead?',
                'a': 'Hybrid Entra Join requires on-premises AD DS, GPOs, Entra Connect sync cycles, and domain line-of-sight, creating fragility for remote workers and extending lateral-movement attack paths from AD. Cloud-Native Entra Join removes AD computer dependencies while Cloud Kerberos Trust preserves seamless SSO to legacy on-premises file shares and print servers.'
            },
            {
                'q': 'How does Microsoft 365 Lighthouse enforce least privilege for Managed Service Providers (MSPs) managing hundreds of customer tenants?',
                'a': 'Lighthouse relies on Granular Delegated Admin Privileges (GDAP) time-bound, role-scoped relationships combined with Entra PIM and Conditional Access, allowing MSPs to deploy baseline Intune/Entra configurations and monitor multi-tenant threats without holding standing Global Admin privileges.'
            }
        ],
        'further_learning': [
            'Cloud Attach Cloud Management Gateway (CMG) with Azure Virtual Machine Scale Sets for managing internet-based MECM clients during transition.',
            'Zero Trust Rapid Modernization Plan (RaMP) alignment across Identity, Endpoints, Data, Apps, Infrastructure, and Network.',
            'Migrating on-premises AD CS PKI certificates to Intune Cloud PKI for cloud-native Wi-Fi/VPN authentication.'
        ]
    },
    'module-12': {
        'target_section_code': '12.6',
        'review_section_code': '12.7',
        'troubleshooting': [
            {
                'issue': 'Azure Log Analytics KQL queries on IntuneAuditLogs or IntuneDevices return zero rows after configuring Diagnostic Settings.',
                'cause': 'Initial Log Analytics ingestion takes 15–60 minutes after enabling Intune Diagnostic Settings, or the required log categories (AuditLogs, OperationalLogs, DeviceComplianceOrg, Devices) were not all checked.',
                'fix': 'In Intune -> Tenant administration -> Diagnostic settings, confirm all four categories are routed to the target Log Analytics workspace, trigger a policy edit or device sync to generate events, and re-run IntuneAuditLogs | take 10 after 20 minutes.'
            },
            {
                'issue': 'Intune Remote Diagnostics collection ("Collect diagnostics") remains stuck in "Pending" for hours on a Windows 11 endpoint.',
                'cause': 'The device is offline/asleep, WNS (Windows Push Notification Service) is blocked by firewall so the push wake-up never reaches the device, or the IntuneManagementExtension service is stopped.',
                'fix': 'Allow outbound TCP 443 to *.notify.windows.com and *.wns.windows.com, confirm the endpoint can manually sync via Settings -> Accounts -> Access work or school -> Info -> Sync, and verify the IME service is Running.'
            },
            {
                'issue': 'MDM Sync fails with error 0x80190190 (Bad Request) or 0x80180014 (Enrollment blocked) in DeviceManagement-Enterprise-Diagnostics-Provider/Admin Event Log.',
                'cause': 'Error 0x80180014 indicates an Enrollment Platform Restriction blocked the OS/personal ownership type; 0x80190190 typically signals a malformed custom OMA-URI payload or invalid XML character.',
                'fix': 'Cross-reference the exact OMA-URI node and Data Type (String vs. Integer vs. XML) in the Event Log details, validate XML escaping, and check Enrollment Platform Restrictions for the target user.'
            },
            {
                'issue': 'Endpoint Analytics Startup Performance and Application Reliability scores show "Insufficient data" for pilot laptops.',
                'cause': 'Fewer than 5 eligible devices have enrolled into Endpoint Analytics, or Windows Diagnostic Data (Telemetry) is set to Security (0) instead of Required (1).',
                'fix': 'Enroll devices via Intune -> Reports -> Endpoint analytics -> Settings -> Intune data collection policy, ensure Windows Telemetry is set to Required, and allow 24–72 hours for baseline aggregation.'
            }
        ],
        'exercises': [
            'Write a KQL query in Azure Log Analytics joining IntuneOperationalLogs and IntuneDevices to list every Non-Compliant device over the past 7 days grouped by OS version and failure reason, then pin it to an Azure Workbook.',
            'Trigger "Collect diagnostics" from Intune Admin Center on WIN11-CLD01, download the resulting .zip bundle, extract the numbered folders, and locate (1) MDMDiagReport.html, (2) IntuneManagementExtension.log, and (3) dsregcmd output.',
            'Reconstruct a complete UTC failure timeline for a simulated Conditional Access block by correlating the Entra Sign-In Correlation ID, Intune Device Compliance Evaluation timestamp, and Windows Event Viewer Event ID 813/814.'
        ],
        'qa': [
            {
                'q': 'Why must you correlate BOTH Entra Sign-In Logs and Intune Device Compliance / Client Event Logs when triaging an "Access Denied — Device Not Compliant" ticket?',
                'a': 'Entra Sign-In logs reveal the exact Device ID, authentication method, and Conditional Access grant control that blocked the token—often exposing a duplicate stale Device ID or missing PRT—while Intune and Windows Event Logs prove which specific compliance setting (BitLocker, Defender risk, OS minimum) triggered the non-compliant state.'
            },
            {
                'q': 'Which Windows Event Viewer channel is the primary source for native MDM CSP policy deployment errors (distinct from Win32 app IME logs)?',
                'a': 'Applications and Services Logs -> Microsoft -> Windows -> DeviceManagement-Enterprise-Diagnostics-Provider -> Admin. Event ID 813/814 indicates policy application, while Event ID 404/850+ surfaces exact CSP HRESULT failure codes.'
            },
            {
                'q': 'How does routing Intune logs to Azure Log Analytics solve Intune\'s native 30-day audit retention limit?',
                'a': 'Intune Admin Center retains audit logs natively for only 30 days. Streaming IntuneAuditLogs, IntuneOperationalLogs, and IntuneDevices to Azure Log Analytics enables up to 730 days of interactive KQL querying (and up to 12 years of archive retention), custom Azure Monitor alerting, and Microsoft Sentinel SIEM correlation.'
            },
            {
                'q': 'What do Intune Enrollment Error Codes 80180003, 80180014, and 80180018 indicate during Windows troubleshooting?',
                'a': '80180003 means the user exceeded their maximum allowed enrolled devices limit; 80180014 means MDM enrollment is blocked by a Platform Restriction (e.g., personal Windows blocked) or DisableEnrollments registry key; 80180018 indicates the user lacks a valid Intune license or is outside the MDM User Scope.'
            }
        ],
        'further_learning': [
            'Microsoft Sentinel + Intune/Entra ID SOAR Playbooks for automated compromised-device isolation and token revocation.',
            'Building executive Intune Power BI dashboards via the Intune Data Warehouse OData feed and Graph Export Jobs.',
            'Advanced Endpoint Analytics (Intune Suite): Anomaly Detection, Battery Health, and Device Query (live KQL across endpoints).'
        ]
    },
    'capstone': {
        'target_section_code': 'Phase 8',
        'troubleshooting': [
            {
                'issue': 'Capstone Phase 2 Conditional Access enforcement locks out a pilot administrator during testing.',
                'cause': 'The administrator account was not tested in Report-Only mode first or the EXCL-ConditionalAccess-BreakGlass role-assignable group was omitted from the policy exclusions.',
                'fix': 'Sign in with bg-emerg-01@<tenant>.onmicrosoft.com, verify the Conditional Access policy Exclusions include EXCL-ConditionalAccess-BreakGlass, revert the policy to Report-Only while inspecting the Sign-in Logs failure reason, then re-enable.'
            },
            {
                'issue': 'Capstone Phase 4 Cloud LAPS + BitLocker + Defender policies succeed on WIN11-CLD01, but WIN11-HYB01 shows "Not Applicable" or "Conflict".',
                'cause': 'Legacy on-premises AD GPOs from DC01 are overriding Windows Defender or BitLocker settings on WIN11-HYB01, or the device was not added to the Hybrid targeting group.',
                'fix': 'Run gpresult /h C:\\Temp\\gpo.html on WIN11-HYB01 to identify conflicting AD GPOs, unlink legacy security GPOs on the pilot OU, verify MDMWinsOverGP is active, and force a gpupdate /force followed by Intune Sync.'
            },
            {
                'issue': 'Capstone Phase 7 headless Microsoft Graph audit script fails with "Unauthorized" when run as an unattended scheduled job.',
                'cause': 'The script attempted interactive Delegated auth instead of Certificate/Managed Identity Application auth, or the Application permissions lacked Admin Consent.',
                'fix': 'Authenticate with Connect-MgGraph -ClientId <AppId> -TenantId <TenantId> -CertificateThumbprint <Thumbprint> and confirm Admin Consent is green for DeviceManagementManagedDevices.Read.All and AuditLog.Read.All.'
            }
        ],
        'exercises': [
            'End-to-End Zero Trust Breach Simulation: On WIN11-CLD01, confirm Office 365 access works while Compliant; trigger a non-compliant condition (e.g., stop the monitored Remediation service or elevate Defender test alert), wait for Intune compliance sync, and capture screenshot evidence of Conditional Access blocking SharePoint while allowing Break-Glass access.',
            'Complete Capstone Evidence Dossier: Export your verified checklist report from the Lab Checklists tab containing UTC timestamps, Entra Sign-In Correlation IDs, Intune Device IDs, BitLocker Recovery Key IDs, and KQL audit query outputs for all 8 Capstone phases.'
        ],
        'qa': [
            {
                'q': 'In the Grand Capstone architecture, why must Identity Governance (Phase 1) and Break-Glass exclusions (Phase 2) be verified BEFORE enabling strict Zero Trust Conditional Access?',
                'a': 'Without verified Break-Glass exclusions, role-assignable groups, and PIM governance, a misconfigured Conditional Access policy (such as requiring Device Compliance on All Cloud Apps before devices are enrolled) can instantaneously lock every administrator out of the Microsoft Entra and Intune portals.'
            },
            {
                'q': 'How do Phases 3, 4, 5, and 6 chain together to guarantee a newly unboxed laptop reaches Zero Trust compliance before accessing corporate data?',
                'a': 'Autopilot + ESP (Phase 3) blocks desktop entry until core security policies and mandatory Win32 apps (Phase 5) finish installing; Defender EDR, ASR, silent BitLocker, and Cloud LAPS (Phase 4) harden the endpoint and report healthy compliance; WUfB Rings (Phase 6) maintain ongoing OS patch compliance—allowing Conditional Access (Phase 2) to grant seamless token issuance.'
            },
            {
                'q': 'During Final Acceptance Sign-Off (Phase 8), what four independent evidence artifacts prove true end-to-end Zero Trust readiness?',
                'a': '(1) Entra Sign-In Log showing Conditional Access = Success with Compliant Device ID and Phishing-Resistant MFA; (2) Intune Device Compliance = Compliant with escrowed BitLocker Key ID and rotated Cloud LAPS timestamp; (3) Defender XDR active healthy sensor with Low/No Risk; and (4) Azure Log Analytics KQL audit trail plus automated Graph compliance report.'
            }
        ],
        'further_learning': [
            'Microsoft SC-500 (successor pathway to AZ-500 retired August 2026), MD-102, and SC-300 hands-on exam lab preparation.',
            'Designing multi-geo & Sovereign Cloud (GCC / GCC High) Intune and Entra ID landing zones.',
            'Automating the entire 8-phase Grand Capstone tenant baseline into Git-versioned Microsoft365DSC templates.'
        ]
    }
}

def main():
    # 1. Fix Module 12 misplaced Q&A in 12.7 vs CHECKLIST first!
    m12_path = os.path.join(DATA_DIR, 'module-12.json')
    m12 = json.load(open(m12_path))
    sec_12_7 = None
    sec_chk = None
    for s in m12['sections']:
        if s['code'] == '12.7':
            sec_12_7 = s
        elif s['kind'] == 'checklist':
            sec_chk = s
    if sec_12_7 and sec_chk and len(sec_12_7['blocks']) == 0:
        # Move Q&A blocks from checklist into 12.7
        qa_blocks = [b for b in sec_chk['blocks'] if b['type'] == 'qa']
        chk_blocks = [b for b in sec_chk['blocks'] if b['type'] == 'checklist']
        if qa_blocks:
            sec_12_7['blocks'] = [
                {'type': 'heading', 'level': 2, 'text': 'Q&A — Exam & Enterprise Interview Preparation', 'id': 'qa-exam-prep-m12', 'page': sec_12_7['startPage']},
                *qa_blocks
            ]
            sec_chk['blocks'] = [
                {'type': 'heading', 'level': 2, 'text': 'Module 12 Final Verification Checklist', 'id': 'mod-12-checklist', 'page': sec_chk['startPage']},
                *chk_blocks
            ]
            with open(m12_path, 'w') as f:
                json.dump(m12, f, ensure_ascii=False)
            print('Fixed Module 12 Section 12.7 misplaced Q&A blocks!')

    # 2. Enrich all 13 module files cleanly (idempotent via marker check)
    all_mod_ids = [f'module-{i:02d}' for i in range(1, 13)] + ['capstone']
    qa_deck = []
    search_index = []
    manifest = json.load(open(os.path.join(DATA_DIR, 'manifest.json')))
    manifest_by_id = {m['id']: m for m in manifest['modules']}

    total_qa = 0
    total_trouble = 0

    for mod_id in all_mod_ids:
        path = os.path.join(DATA_DIR, f'{mod_id}.json')
        mod = json.load(open(path))
        enr = ENRICHMENTS.get(mod_id)

        if enr:
            # Find target troubleshooting section and review/Q&A section
            tr_sec = next((s for s in mod['sections'] if s['code'] == enr['target_section_code']), mod['sections'][-1])
            rev_code = enr.get('review_section_code', enr['target_section_code'])
            rev_sec = next((s for s in mod['sections'] if s['code'] == rev_code), tr_sec)

            # Avoid duplicate injection on re-run
            already_tr = any(b.get('id') == f'enh-trouble-{mod_id}' for b in tr_sec['blocks'])
            if not already_tr and enr.get('troubleshooting'):
                tr_sec['blocks'].append({
                    'type': 'heading',
                    'level': 2,
                    'text': 'Expanded Solutions, Troubleshooting & Fixes',
                    'id': f'enh-trouble-{mod_id}',
                    'page': tr_sec['endPage']
                })
                tr_sec['blocks'].append({
                    'type': 'troubleshooting',
                    'items': enr['troubleshooting'],
                    'page': tr_sec['endPage']
                })

            already_rev = any(b.get('id') == f'enh-exercises-{mod_id}' for b in rev_sec['blocks'])
            if not already_rev:
                if enr.get('exercises'):
                    rev_sec['blocks'].append({
                        'type': 'heading',
                        'level': 2,
                        'text': 'Additional Practical Exercises',
                        'id': f'enh-exercises-{mod_id}',
                        'page': rev_sec['endPage']
                    })
                    rev_sec['blocks'].append({
                        'type': 'list',
                        'ordered': True,
                        'items': [{'runs': [{'t': ex}], 'text': ex, 'nested': False} for ex in enr['exercises']],
                        'page': rev_sec['endPage']
                    })

                if enr.get('qa'):
                    rev_sec['blocks'].append({
                        'type': 'heading',
                        'level': 2,
                        'text': 'Additional Q&A (Interview & Exam Prep)',
                        'id': f'enh-qa-{mod_id}',
                        'page': rev_sec['endPage']
                    })
                    rev_sec['blocks'].append({
                        'type': 'qa',
                        'items': enr['qa'],
                        'page': rev_sec['endPage']
                    })

                if enr.get('further_learning'):
                    rev_sec['blocks'].append({
                        'type': 'heading',
                        'level': 2,
                        'text': 'Further Learning Topics',
                        'id': f'enh-further-{mod_id}',
                        'page': rev_sec['endPage']
                    })
                    rev_sec['blocks'].append({
                        'type': 'list',
                        'ordered': False,
                        'items': [{'runs': [{'t': fl}], 'text': fl, 'nested': False} for fl in enr['further_learning']],
                        'page': rev_sec['endPage']
                    })

            with open(path, 'w') as f:
                json.dump(mod, f, ensure_ascii=False)

        # Rebuild synchronized Q&A deck, manifest counts & search index
        mod_qa_count = 0
        m_entry = manifest_by_id[mod_id]
        sec_map = {s['id']: s for s in m_entry['sections']}

        for sec in mod['sections']:
            sec_qa = 0
            text_parts = [sec['title']]
            for blk in sec['blocks']:
                bt = blk['type']
                if bt == 'heading':
                    text_parts.append(blk['text'])
                elif bt == 'paragraph':
                    text_parts.append(blk['text'])
                elif bt == 'list':
                    for li in blk['items']:
                        text_parts.append(li['text'])
                elif bt == 'code':
                    text_parts.append(blk['content'][:300])
                elif bt == 'troubleshooting':
                    total_trouble += len(blk['items'])
                    for ti in blk['items']:
                        text_parts.append(ti['issue'] + ' ' + ti['cause'] + ' ' + ti['fix'])
                elif bt == 'qa':
                    for pair in blk['items']:
                        if not pair.get('q') or not pair.get('a'):
                            continue
                        sec_qa += 1
                        mod_qa_count += 1
                        total_qa += 1
                        qa_deck.append({
                            'id': f'qa-{total_qa}',
                            'question': pair['q'],
                            'answer': pair['a'],
                            'moduleId': mod['id'],
                            'moduleCode': mod['code'],
                            'moduleTitle': mod['title'],
                            'sectionId': sec['id'],
                            'sectionCode': sec['code'],
                            'sectionTitle': sec['title'],
                            'page': blk.get('page', sec['startPage'])
                        })
                        text_parts.append(pair['q'])

            if sec['id'] in sec_map:
                sec_map[sec['id']]['qaCount'] = sec_qa

            blob = re.sub(r'\s+', ' ', ' '.join(text_parts)).strip()
            search_index.append({
                'moduleId': mod['id'],
                'moduleCode': mod['code'],
                'moduleTitle': mod['title'],
                'sectionId': sec['id'],
                'code': sec['code'],
                'title': sec['title'],
                'kind': sec['kind'],
                'page': sec['startPage'],
                'snippet': blob[:260],
                'keywords': blob[:1800].lower()
            })

        m_entry['qaCount'] = mod_qa_count

    manifest['stats']['qaItems'] = total_qa
    manifest['stats']['troubleshootingItems'] = total_trouble

    with open(os.path.join(DATA_DIR, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, ensure_ascii=False)
    with open(os.path.join(DATA_DIR, 'qa.json'), 'w') as f:
        json.dump(qa_deck, f, ensure_ascii=False)
    with open(os.path.join(DATA_DIR, 'search-index.json'), 'w') as f:
        json.dump(search_index, f, ensure_ascii=False)

    print(f'=== ENRICHMENT COMPLETE ===')
    print(f'Total Q&A items across all 12 Modules + Capstone: {total_qa}')
    print(f'Total structured Troubleshooting Issue/Cause/Fix cards: {total_trouble}')
    for m in manifest['modules']:
        print(f"  {m['code']:8s} | QA:{m['qaCount']:2d} | {m['title']}")

if __name__ == '__main__':
    main()
