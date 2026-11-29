package expo.modules.fitcorewhatsapp

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.core.content.FileProvider
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * One-go receipt card on WhatsApp (fitcore/HANDOFF.md decision 30).
 *
 * 1. Open the member's chat with WhatsApp's documented click-to-chat link
 *    (api.whatsapp.com/send?phone=), which works for numbers never seen before.
 * 2. After a short delay, send the card picture with its caption to WhatsApp
 *    with the number in the "jid" extra (undocumented). Vishva's test showed
 *    WhatsApp honours it once the chat has been opened.
 *
 * Step 2 runs while FitCore is in the background. Android blocks that unless
 * "The app has the SYSTEM_ALERT_WINDOW permission granted by the user"
 * (developer.android.com/guide/components/activities/background-starts), so
 * JS only calls sendCardToNumber when canDrawOverlays() is true.
 */
class FitcoreWhatsappModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.AppContextLost()

  private fun installed(pkg: String): Boolean =
    try {
      context.packageManager.getPackageInfo(pkg, 0)
      true
    } catch (e: Exception) {
      false
    }

  override fun definition() = ModuleDefinition {
    Name("FitcoreWhatsapp")

    Function("isWhatsAppInstalled") { installed(WHATSAPP) }

    Function("canDrawOverlays") { Settings.canDrawOverlays(context) }

    Function("openOverlaySettings") {
      val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + context.packageName))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("sendCardToNumber") { number: String, filePath: String, caption: String, delayMs: Int ->
      val file = File(filePath.removePrefix("file://"))
      // react-native-share's FileProvider serves the cache directory, where the captured card lives.
      val uri = FileProvider.getUriForFile(context, context.packageName + ".rnshare.fileprovider", file)
      context.grantUriPermission(WHATSAPP, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)

      val openChat = Intent(Intent.ACTION_VIEW, Uri.parse("https://api.whatsapp.com/send?phone=$number"))
        .setPackage(WHATSAPP)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      (appContext.currentActivity ?: context).startActivity(openChat)

      Handler(Looper.getMainLooper()).postDelayed({
        val send = Intent(Intent.ACTION_SEND).apply {
          type = "image/png"
          setPackage(WHATSAPP)
          putExtra(Intent.EXTRA_STREAM, uri)
          putExtra(Intent.EXTRA_TEXT, caption)
          putExtra("jid", "$number@s.whatsapp.net")
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
          context.startActivity(send)
        } catch (e: Exception) {
          // WhatsApp gone or the launch refused: the chat stays open; the receipt screen offers a resend.
        }
      }, delayMs.toLong())
      true
    }
  }

  companion object {
    private const val WHATSAPP = "com.whatsapp"
  }
}
