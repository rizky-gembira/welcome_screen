import frappe

def boot_session(bootinfo):
    user = frappe.session.user

    # Jangan redirect Administrator
    if user == "Administrator":
        return

    # Landing page route
    bootinfo.home_page = "landing-page"