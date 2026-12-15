# Build the public portfolio after Jekyll has generated the legacy routes.
require "json"
require "open3"
Jekyll::Hooks.register :site, :post_write do |site|
  routes = site.pages.select { |p| p.url.start_with?("/videos/") }.map { |p|
    [p.url, p.data["video_id"].to_s]
  }
  input = JSON.generate({ "videos" => site.data.fetch("videos"), "routes" => routes })
  output, status = Open3.capture2e("python3", File.join(site.source, "_scripts", "publish_portfolio.py"),
                                   site.source, site.dest, stdin_data: input)
  puts output
  raise "Portfolio build failed" unless status.success?
end
