# Infrastructure Design Questions

The host, the free plan and the limits are settled. Only the tools are open, because the project needs the owner's yes for every tool.

## Q1. [Product owner] May Cloudflare's own tool, Wrangler, be installed on this computer?

It does two things: it runs the online service on this computer for testing, and it puts the service online. It is free, and comes from Cloudflare. It brings a number of packages by other people with it. It would go in a folder of its own next to the project, so the project stays without packages, and the game never needs it. Its reports about usage to Cloudflare would be switched off.

A. Yes, for testing and for publishing
B. Only for testing. The owner puts the service online by hand, on Cloudflare's website
C. No. Everything by hand, and real connections are only tested once the service is online
X. Other (please specify)

[Answer]: A. Yes, for testing and for publishing
