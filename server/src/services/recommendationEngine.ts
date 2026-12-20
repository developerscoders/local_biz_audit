import { AuditFinding, RecommendationItem } from '../types/audit.js';

export function generateRecommendations(findings: AuditFinding[]): RecommendationItem[] {
  const recommendations: RecommendationItem[] = [];

  // Filter for failures and warnings
  const actionableFindings = findings.filter(
    (f) => f.status === 'fail' || f.status === 'warning'
  );

  for (const finding of actionableFindings) {
    let priority: 'high' | 'medium' | 'low' = 'medium';
    let effort: 'Quick Fix' | 'Moderate' | 'Technical' = 'Moderate';
    let whyItMatters = '';
    let title = finding.label;

    switch (finding.id) {
      case 'robots-noindex':
        priority = 'high';
        effort = 'Quick Fix';
        title = 'Remove noindex Directive to Allow Search Visibility';
        whyItMatters = 'A noindex tag instructs Google and Bing to omit your website entirely from search indices, preventing any organic customer traffic.';
        break;

      case 'https-security':
        priority = 'high';
        effort = 'Moderate';
        title = 'Migrate Website to Secure HTTPS Protocol';
        whyItMatters = 'Modern browsers warn users with "Not Secure" flags on plain HTTP websites, eroding customer trust and negatively impacting Google rankings.';
        break;

      case 'mobile-viewport':
        priority = 'high';
        effort = 'Quick Fix';
        title = 'Configure Responsive Mobile Viewport';
        whyItMatters = 'Over 60% of local searches originate on mobile phones. Without a responsive viewport tag, your site appears shrunk and broken on smartphones.';
        break;

      case 'title-tag':
        if (finding.status === 'fail') {
          priority = 'high';
          effort = 'Quick Fix';
          title = 'Add Primary Title Tag with Core Service and City';
          whyItMatters = 'The title tag is Google’s primary ranking signal for webpage content and the bold clickable blue headline in search results.';
        } else {
          priority = 'medium';
          effort = 'Quick Fix';
          title = 'Refine Title Tag Length to 30–60 Characters';
          whyItMatters = 'Titles that are too short fail to target search queries, while overly long titles get truncated with an ellipsis in search snippets.';
        }
        break;

      case 'meta-description':
        priority = finding.status === 'fail' ? 'high' : 'medium';
        effort = 'Quick Fix';
        title = 'Add Compelling Meta Description for Search Snippets';
        whyItMatters = 'A clear, benefit-driven meta description drastically improves click-through rates from search results to your website.';
        break;

      case 'headings-h1':
        priority = finding.status === 'fail' ? 'high' : 'medium';
        effort = 'Quick Fix';
        title = finding.status === 'fail' ? 'Add a Main H1 Heading' : 'Consolidate to a Single Main H1 Heading';
        whyItMatters = 'Headings establish document topic hierarchy for both accessibility tools and search engine topic classification algorithms.';
        break;

      case 'broken-links':
        priority = 'high';
        effort = 'Moderate';
        title = 'Repair Broken Internal Links (404 Not Found)';
        whyItMatters = 'Broken links damage customer conversion rates, generate frustrating dead ends, and waste crawler bandwidth.';
        break;

      case 'mixed-content':
        priority = 'high';
        effort = 'Quick Fix';
        title = 'Resolve Insecure Mixed Content Assets';
        whyItMatters = 'Chrome and Safari actively block insecure HTTP images, fonts, and scripts on HTTPS websites, causing broken layouts and padlock warnings.';
        break;

      case 'images-alt':
        priority = 'medium';
        effort = 'Moderate';
        title = 'Add Missing Image Alt Text Attributes';
        whyItMatters = 'Alt tags enable search engines to index your images for visual search and make your website accessible to visually impaired visitors.';
        break;

      case 'sitemap-xml':
        priority = 'medium';
        effort = 'Quick Fix';
        title = 'Publish XML Sitemap and Submit to Search Consoles';
        whyItMatters = 'An XML sitemap helps search bots instantly discover new pages, service updates, and blog articles.';
        break;

      case 'canonical-tag':
        priority = 'medium';
        effort = 'Quick Fix';
        title = 'Declare Self-Referential Canonical Tag';
        whyItMatters = 'Canonical tags prevent duplicate content penalties from tracking query parameters, HTTP/HTTPS splits, or trailing slash discrepancies.';
        break;

      case 'opengraph-metadata':
        priority = 'medium';
        effort = 'Quick Fix';
        title = 'Implement OpenGraph Tags for Social Sharing Previews';
        whyItMatters = 'When clients or prospects share your website on WhatsApp, LinkedIn, or Facebook, OpenGraph tags ensure an attractive thumbnail card appears.';
        break;

      case 'structured-data':
        priority = 'medium';
        effort = 'Moderate';
        title = 'Embed LocalBusiness Schema.org Structured Data';
        whyItMatters = 'Structured JSON-LD schema helps Google display rich snippets with your business hours, telephone number, address, and star ratings.';
        break;

      case 'security-headers':
        priority = 'low';
        effort = 'Moderate';
        title = 'Configure HSTS and Protective Security Headers';
        whyItMatters = 'Security headers protect visitors from clickjacking, MIME-sniffing vulnerabilities, and downgrade attacks.';
        break;

      case 'server-latency':
        priority = finding.status === 'fail' ? 'high' : 'medium';
        effort = 'Technical';
        title = 'Reduce Server Response Time (TTFB)';
        whyItMatters = 'A sluggish initial server response delays all subsequent page rendering, leading to high visitor bounce rates.';
        break;

      case 'pagespeed-score':
        priority = finding.status === 'fail' ? 'high' : 'medium';
        effort = 'Technical';
        title = 'Optimize Core Web Vitals and Mobile Performance';
        whyItMatters = 'Google uses page speed as an official mobile ranking factor, and 53% of mobile visits are abandoned if pages take longer than 3 seconds to load.';
        break;

      case 'redirect-chain':
        priority = finding.status === 'fail' ? 'high' : 'medium';
        effort = 'Moderate';
        title = 'Eliminate Intermediate Redirect Hops';
        whyItMatters = 'Redirect chains introduce unnecessary network round trips and can cause search crawlers to abandon following links.';
        break;

      default:
        priority = finding.severity === 'high' ? 'high' : finding.severity === 'medium' ? 'medium' : 'low';
        whyItMatters = 'Resolving this finding improves your overall technical website health.';
    }

    recommendations.push({
      id: `rec-${finding.id}`,
      category: finding.category,
      priority,
      title,
      issue: finding.label,
      whyItMatters,
      evidence: finding.evidence,
      action: finding.recommendation,
      effort,
    });
  }

  // Sort by priority: high first, then medium, then low
  const priorityWeight = { high: 0, medium: 1, low: 2 };
  recommendations.sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]);

  return recommendations;
}
