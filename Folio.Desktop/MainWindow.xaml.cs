using Microsoft.Web.WebView2.Core;
using System.IO;
using System.Windows;

namespace Folio.Desktop;

public partial class MainWindow : Window
{
    public MainWindow() { InitializeComponent(); Loaded += MainWindow_Loaded; }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        try
        {
            var webRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
            if (!File.Exists(Path.Combine(webRoot, "index.html")))
            {
                MessageBox.Show("Folio's web interface was not built. Run 'pnpm build' inside folio.server, then start Folio.Desktop again.", "Folio");
                Close(); return;
            }
            await FolioView.EnsureCoreWebView2Async();
            FolioView.CoreWebView2.SetVirtualHostNameToFolderMapping("folio.local", webRoot, CoreWebView2HostResourceAccessKind.Allow);
            FolioView.Source = new Uri("https://folio.local/index.html?desktop=1");
        }
        catch (Exception ex) { MessageBox.Show($"Folio could not start: {ex.Message}", "Folio"); Close(); }
    }
}