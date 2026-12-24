using System.Web.Mvc;

namespace PhonebookApp.Controllers
{
    public class HomeController : Controller
    {
        public ActionResult Index()
        {
            return RedirectToAction("Index", "Contacts");
        }
    }
}
