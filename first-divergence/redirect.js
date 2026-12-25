const destination = document.querySelector('link[rel="canonical"]').href;
location.replace(destination + location.search + location.hash);
