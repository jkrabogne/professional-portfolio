/* Content adapted from KB-INFRA-BC-001, version 1.0. Commands are reference text. */
module.exports = (() => {
  const account = "whoami";
  const membership = "Get-CimInstance Win32_ComputerSystem |\n    Select-Object Name, Domain, PartOfDomain, Workgroup";
  const navServices = "Get-Service |\n    Where-Object { $_.Name -like '*DynamicsNav*' } |\n    Select-Object Name, Status, StartType";
  const serviceIdentity = "Get-CimInstance Win32_Service |\n    Where-Object { $_.Name -like '*DynamicsNav*' } |\n    Select-Object Name, StartName, State, StartMode";
  const unjoin = "Remove-Computer -UnjoinDomainCredential (Get-Credential) -PassThru -Force -Restart";
  const rejoin = "Add-Computer -DomainName '<DOMAIN_FQDN>' -Credential (Get-Credential) -Restart";
  const sql = "Test-NetConnection <SQL_SERVER> -Port 1433";
  const events = "$StartTime = (Get-Date).AddMinutes(-30)\nGet-WinEvent -FilterHashtable @{\n    LogName   = 'System'\n    StartTime = $StartTime\n    Level     = 1,2,3\n} -ErrorAction SilentlyContinue |\n    Select-Object TimeCreated, ProviderName, Id, LevelDisplayName, Message";

  return {
    meta: {
      id: "KB-INFRA-BC-001",
      title: "Removing a Windows Server from an Active Directory Domain",
      subtitle: "Post-change validation for Microsoft Dynamics NAV / Business Central services, user access, and legacy Windows identity references",
      version: "1.0",
      reviewed: "August 2026",
      classification: "Internal Use",
      type: "General Technical Procedure",
      owner: "Infrastructure / Application Support",
      audience: "System Administrators, Infrastructure Engineers, Application Support",
      reviewCycle: "Review after major Windows Server, authentication, or application platform changes.",
      pageCount: 12
    },
    phases: [
      {
        id: "prepare",
        title: "Prepare the change",
        summary: "Confirm who can recover the server, what must be backed up, and when the change is authorized.",
        pages: "pp. 3–4",
        blocks: [
          {
            title: "Establish access and ownership",
            text: "Schedule an approved maintenance window and record the change. Assign an application owner or tester to validate access after the restart.",
            items: [
              "Test interactive and remote sign-in with an authorized local administrator or recovery account. If the only usable login is a domain account, stop and establish local access.",
              "Confirm access to an authorized domain account with permission to unjoin the server. Verify console or out-of-band access where available.",
              "Confirm the rollback owner, credentials, recovery method, and estimated recovery time."
            ]
          },
          {
            title: "Prepare recovery points",
            items: [
              "Complete and verify the approved server recovery point and application-consistent SQL database backups.",
              "Record NAV / Business Central instance configuration and service settings, plus IIS configuration where the server hosts web components.",
              "Document service accounts, tasks, certificates, bindings, firewall rules, DNS settings, and integration endpoints.",
              "A VM snapshot may supplement the approved recovery plan. Follow the standard server and database recovery process."
            ]
          },
          {
            title: "Environment worksheet",
            columns: ["Item", "Value to record"],
            rows: [
              ["Server name", "<SERVER_NAME>"],
              ["Current domain", "<DOMAIN_FQDN>"],
              ["Target workgroup", "WORKGROUP or the approved workgroup name"],
              ["Local recovery account", "<SERVER_NAME>\\<LOCAL_ADMIN>"],
              ["NAV / BC service instances", "<INSTANCE_LIST>"],
              ["Database server and database", "<SQL_SERVER> / <DATABASE_NAME>"],
              ["Application URL", "<APPLICATION_URL>"],
              ["Maintenance window", "<START_TIME> to <END_TIME>"],
              ["Rollback owner", "<NAME_OR_TEAM>"]
            ]
          }
        ]
      },
      {
        id: "baseline",
        title: "Capture the baseline",
        summary: "Record domain membership, expected service states, dependencies, and a working application sign-in.",
        pages: "pp. 5–6",
        blocks: [
          {
            title: "Verify the local security context",
            text: "Open Windows PowerShell as administrator. Confirm that the account resolves to the intended <SERVER_NAME>\\<USERNAME>.",
            code: account
          },
          {
            title: "Record domain membership",
            text: "Record the computer name and current domain. A domain-joined server should report PartOfDomain as True. The Workgroup field can be blank.",
            code: membership
          },
          {
            title: "Record the expected state of each instance",
            text: "Record intentionally Running and Stopped instances so the post-restart comparison reflects the expected state of each service.",
            code: "Get-Service |\n    Where-Object { $_.Name -like '*DynamicsNav*' } |\n    Select-Object Name, DisplayName, Status, StartType"
          },
          {
            title: "Review service logon accounts",
            text: "Check each StartName. A DOMAIN\\Account identity may lose authentication or access to downstream resources after the unjoin.",
            code: serviceIdentity
          },
          {
            title: "Inventory other domain dependencies",
            items: [
              "Review Task Scheduler accounts, stored credentials, and IIS application pool identities.",
              "Review SQL services, SQL Agent proxies, linked servers, and Windows-authenticated database connections.",
              "Identify UNC paths, shares, printers, backup repositories, and integration drop folders.",
              "Record certificates, service principal names, and settings supplied through Group Policy.",
              "Check dependencies in monitoring, antivirus, patching, remote management, and privileged access tools."
            ]
          },
          {
            title: "Capture application evidence",
            text: "Record the URL, instance, database, and authentication method. Sign in as an authorized user, open a read-only inquiry, and record any existing warnings."
          }
        ]
      },
      {
        id: "unjoin",
        title: "Remove the server from the domain",
        summary: "Use the tested local account during the approved window and plan for the remote session to disconnect.",
        pages: "p. 6",
        blocks: [
          {
            title: "Confirm readiness for the restart",
            text: "Sign in with the tested local administrator or recovery account. Open an elevated Windows PowerShell session and confirm the account with whoami. Verify that the maintenance window is active, required business activity has stopped, and stakeholders are ready."
          },
          {
            title: "Unjoin with an authorized credential",
            text: "The example prompts securely for domain credentials and restarts the server. Close administrative tools first. Keep passwords out of scripts, chat, screenshots, and change records.",
            code: unjoin
          },
          {
            title: "When the restart requires separate confirmation",
            text: "Omit -Restart, review the unjoin result, and restart through the approved method. The membership change takes effect after the reboot."
          }
        ]
      },
      {
        id: "infrastructure",
        title: "Verify the workgroup and network",
        summary: "Reconnect locally, verify the membership change, and check connectivity and event logs across the reboot.",
        pages: "pp. 6–7",
        blocks: [
          {
            title: "Reconnect and verify workgroup membership",
            text: "Wait for startup to complete and reconnect as <SERVER_NAME>\\<LOCAL_ADMIN>. Run the same membership query used for the baseline.",
            code: membership,
            columns: ["Field", "Expected after restart"],
            rows: [
              ["Name", "<SERVER_NAME>"],
              ["Domain", "WORKGROUP or the configured workgroup name"],
              ["PartOfDomain", "False"],
              ["Workgroup", "WORKGROUP or the configured workgroup name"]
            ]
          },
          {
            title: "Test time, DNS, and endpoint reachability",
            text: "Use the actual SQL port and application endpoint values for this environment. Check the database and the API, web service, file-share, and integration dependencies identified before the change.",
            code: "Get-Date\nGet-DnsClientServerAddress -AddressFamily IPv4\n" + sql + "\nTest-NetConnection <APPLICATION_ENDPOINT> -Port <PORT>"
          },
          {
            title: "Review the reboot window",
            text: "Inspect System and Application logs for service logon, authentication, DNS, network, and application startup failures. The example queries the System log for the last 30 minutes. Adjust the window to cover the restart.",
            code: events
          }
        ]
      },
      {
        id: "application",
        title: "Validate NAV and Business Central",
        summary: "Compare services against the baseline, then test the client, database, integrations, and representative user access.",
        pages: "pp. 7–8",
        blocks: [
          {
            title: "Check service startup",
            text: "Check immediately after restart, then recheck after 60 seconds if an instance is still starting. Use the normal startup time for this environment when deciding to investigate.",
            code: navServices,
            columns: ["Observed state", "Interpretation and action"],
            rows: [
              ["Running", "Startup has completed. Continue with client and application checks."],
              ["StartPending", "Allow initialization time and recheck. Review application and event logs if the delay exceeds the baseline."],
              ["Stopped, expected", "An intentionally stopped instance matches its baseline. Leave it in its expected state."],
              ["Stopped, unexpected", "Check logon identity, dependencies, configuration, and event logs before starting the service manually."]
            ]
          },
          {
            title: "Inspect service logon and exit codes",
            text: "A former domain account may fail to authenticate. Use the approved service-account process for any credential changes. Substituting a local administrator as a workaround is outside that process.",
            code: "Get-CimInstance Win32_Service |\n    Where-Object { $_.Name -like '*DynamicsNav*' } |\n    Select-Object Name, StartName, State, ExitCode, ServiceSpecificExitCode"
          },
          {
            title: "Test the application path",
            items: [
              "Open the expected web or Windows client and confirm the intended instance responds.",
              "Sign in with an authorized identity and open a read-only page to verify database access.",
              "Validate critical integrations, web services, scheduled processes, and background jobs where applicable.",
              "Compare results with the pre-change baseline and attach evidence to the change record."
            ]
          },
          {
            title: "Validate Business Central user administration",
            items: [
              "Open the Users page as an authorized administrator. Verify active users and their association with the intended authentication method.",
              "Where permitted, perform a controlled user creation or update test.",
              "Confirm permission sets and user groups and test sign-in with a representative non-administrator account."
            ]
          }
        ]
      }
    ],
    reference: [
      {
        id: "scope",
        title: "Scope and assumptions",
        summary: "For Windows Server systems hosting or supporting Dynamics NAV or Business Central on premises.",
        pages: "pp. 2–3",
        blocks: [
          {title: "Included work", text: "Capture membership and service baselines, remove the server from the domain, verify local and application access, investigate legacy SIDs, and plan rollback or a separate username cleanup."},
          {title: "Outside this change", items: [
            "Deleting Active Directory objects or migrating service accounts to local, group managed, or cloud identities.",
            "Redesigning SQL authentication or migrating databases.",
            "Changing Entra Connect, hybrid identity, tenant configuration, or federation.",
            "Installing application upgrades or cumulative updates."
          ]},
          {title: "Assumptions", text: "The target server will no longer depend on the existing domain for authentication or name resolution. Production work requires an approved change, environment-specific testing, verified backups, authorized domain credentials, a tested recovery account, and an application tester."}
        ]
      },
      {
        id: "risks",
        title: "Risks and mitigations",
        summary: "Windows membership, services, scheduled work, and application sign-in have distinct dependencies.",
        pages: "pp. 3–4",
        blocks: [
          {
            title: "Dependency review",
            columns: ["Risk", "Potential effect", "Mitigation"],
            rows: [
              ["Loss of domain authentication", "Domain accounts may lose local or remote access.", "Test a local administrator account before the change."],
              ["Service logon failure", "Services using domain accounts may fail at startup.", "Inventory Log On As identities and arrange approved reconfiguration in advance."],
              ["Scheduled task failure", "Tasks using a domain identity may stop running.", "Review task identities and stored credentials."],
              ["Network resource failure", "Shares, UNC paths, printers, or integrations may reject access.", "Identify domain resources and arrange replacement access."],
              ["DNS or name resolution", "Application connections may fail.", "Record DNS settings and test endpoints after restart."],
              ["Application access", "An instance may start while sign-in or integrations fail.", "Test the service, database, web client, and user sign-in."],
              ["Unresolved Windows SIDs", "Legacy usernames may display as identifier strings.", "Check the active authentication method and access before cleanup."]
            ]
          }
        ]
      },
      {
        id: "identity",
        title: "Legacy Windows SIDs and Entra ID",
        summary: "Determine whether an unresolved Windows identity affects the active sign-in path.",
        pages: "pp. 8–9",
        blocks: [
          {title: "Why a SID appears", text: "Windows stores a security identifier for each security principal. Resolving it to DOMAIN\\User can require the old domain. A stored Windows reference may therefore display as S-1-5-21-<DOMAIN_IDENTIFIER>-<RELATIVE_IDENTIFIER>."},
          {title: "When the display is cosmetic", text: "Confirm Entra ID provides authentication, the application record maps to the correct Entra identity, and the user can sign in with the expected company access and permission sets. Verify that the active flow does not use the legacy Windows User Name field."},
          {title: "When to investigate", items: [
            "The instance still requires Windows authentication or a user cannot sign in.",
            "A service, web service, task, or integration still uses the old domain identity.",
            "Duplicate records, conflicting mappings, or permissions assigned to obsolete records appear."
          ]},
          {title: "Preserve identity evidence", text: "Map the record, confirm its authentication method, capture permissions, and test access before changing or deleting a SID-based entry."}
        ]
      },
      {
        id: "cleanup",
        title: "Username standardization",
        summary: "Schedule identity cleanup as a separately approved activity unless restoration requires an explicitly approved change.",
        pages: "p. 9",
        blocks: [
          {title: "Mapping worksheet", items: [
            "Current Business Central username and display name",
            "Microsoft 365 / Entra email or UPN and Entra object ID where available",
            "Existing Windows User Name or SID",
            "Company access, permission sets, and groups",
            "Account status (active, disabled, duplicate, or proposed for removal)",
            "Approved standardized username and owner approval"
          ]},
          {title: "Controlled cleanup sequence", items: [
            "Obtain the application owner’s approved mapping and match each record to its Entra identity.",
            "Identify duplicate, inactive, orphaned, and shared accounts. Export existing permission sets, groups, and company access.",
            "Confirm the naming convention and approved changes. Test first in a non-production or controlled environment where available.",
            "Verify representative sign-in and permissions, then apply approved production changes in the separate window.",
            "Retain the approved mapping and before-and-after evidence."
          ]}
        ]
      },
      {
        id: "troubleshooting",
        title: "Troubleshooting",
        summary: "Match an observed symptom to its likely dependency and supporting checks.",
        pages: "pp. 9–10",
        blocks: [
          {
            title: "Symptom guide",
            columns: ["Symptom", "Likely cause", "Checks"],
            rows: [
              ["Cannot sign in after restart", "Former domain identity or incorrect local account syntax.", "Use <SERVER_NAME>\\<LOCAL_ADMIN>. Verify the account is enabled and use console access if remote access fails."],
              ["Remove-Computer returns access denied", "Session elevation, domain permissions, or domain connectivity.", "Verify elevation, authorized credentials, DNS, time, and domain controller connectivity."],
              ["Service remains StartPending", "Slow initialization, database delay, certificate issue, or dependency timeout.", "Compare normal startup timing. Review NAV, Application, and System logs and test SQL and endpoints."],
              ["NAV / BC service is stopped", "Service logon failure or a configuration dependency.", "Check StartName, logon events, configuration, database access, certificates, and dependent services."],
              ["Web client unavailable while service runs", "IIS, URL ACL, certificate, firewall, or web component.", "Check IIS sites and pools, bindings, certificates, listening ports, and the application endpoint."],
              ["Windows User Name shows a SID", "The former domain account name cannot be resolved.", "Verify Entra sign-in and the user mapping before considering cleanup."],
              ["Entra user cannot sign in", "Identity mapping, tenant settings, token configuration, or permissions.", "Verify the Entra identity, application record, authentication settings, license, and permission assignments."],
              ["Scheduled process stopped", "Task or service still uses a domain identity.", "Review Task Scheduler identities, service logon, stored credentials, and resource permissions."]
            ]
          }
        ]
      },
      {
        id: "rollback",
        title: "Rollback and domain rejoin",
        summary: "The change owner authorizes reversal when critical functions cannot be restored within the outage window.",
        pages: "p. 10",
        blocks: [
          {title: "Prepare for rejoin", text: "Confirm working DNS, domain controller connectivity, authorized credentials, and a functional local administrator account."},
          {title: "Example rejoin command", text: "Substitute the approved domain name. This command prompts for credentials and restarts the server.", code: rejoin},
          {title: "Revalidate after restart", text: "Check membership, Group Policy, service logon, tasks, application services, database connectivity, and user access. Review any permission or configuration changes made during troubleshooting."},
          {title: "Restore through the approved recovery process", text: "Coordinate with database and application owners before reverting a transaction-processing server. Confirm database consistency, application configuration, and integrations after restoration."}
        ]
      }
    ],
    checklist: [
      "Confirm the approved change and maintenance window.",
      "Test local administrator sign-in before domain removal.",
      "Confirm domain credentials and out-of-band access.",
      "Complete required server, SQL database, and application backups.",
      "Record domain membership and the NAV / BC service baseline.",
      "Review service accounts, scheduled tasks, IIS identities, and network dependencies.",
      "Remove the server from the domain and restart it.",
      "Confirm post-change workgroup membership.",
      "Validate time, DNS, SQL connectivity, and required endpoints.",
      "Confirm required NAV / BC services match their expected state.",
      "Test application sign-in and read-only functionality.",
      "Validate user administration and representative user sign-in.",
      "Assess and document legacy SID-based entries.",
      "Assign any username cleanup to a separate approved activity.",
      "Review event logs and attach evidence to the change record.",
      "Inform stakeholders of the final status and outstanding actions."
    ],
    recordFields: [
      "Change reference", "Server name", "Original domain", "Target workgroup",
      "Execution date and time", "Executed by", "Local recovery account tested", "Backup references",
      "Pre-change NAV / BC service state", "Post-change NAV / BC service state",
      "Application validation result", "User sign-in validation result", "Issues encountered",
      "Resolution or rollback action", "Outstanding follow-up", "Approver / closure confirmation"
    ],
    commands: [
      {title: "Confirm current account", code: account, note: "Confirm the expected tested local account."},
      {title: "Check domain or workgroup state", code: membership, note: "Compare computer name, domain, membership flag, and workgroup before and after restart."},
      {title: "List NAV services", code: navServices, note: "Compare each instance with its recorded baseline."},
      {title: "Review NAV service identities", code: serviceIdentity, note: "Review domain identities that may lose authentication after the change."},
      {title: "Remove server from domain", code: unjoin, note: "Prompts for an authorized domain credential and restarts the server. Use the approved maintenance window."},
      {title: "Rejoin server to domain", code: rejoin, note: "For an authorized rollback. Substitute the domain, verify DNS and domain controller access, and plan for restart."},
      {title: "Test SQL connectivity", code: sql, note: "Replace the target and use the actual SQL port for the environment."},
      {title: "Review recent system events", code: events, note: "Adjust the time window to cover the reboot. Review Application logs as well."}
    ]
  };
})();
